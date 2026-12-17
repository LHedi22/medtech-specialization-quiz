/**
 * k6 load test: a cohort taking the questionnaire at the same time.
 *
 * Each virtual user is one student: opens the landing and start pages, starts an attempt
 * with a throwaway email, answers every item in batches at a human pace (about 16 minutes),
 * submits, opens the report and downloads the PDF. See load/README.md before running it.
 *
 *   pnpm load:prepare
 *   BASE_URL=https://<preview>.vercel.app k6 run load/quiz.js
 */
import { check, fail, sleep as pause } from "k6";
import { parseHTML } from "k6/html";
import http from "k6/http";
import { Trend } from "k6/metrics";

const BASE_URL = (__ENV.BASE_URL || "").replace(/\/$/, "");
const STUDENTS = Number(__ENV.STUDENTS || 150);
const HOLD = __ENV.HOLD || "20m";
// Seconds per question. 8 s x 119 items is about a 16-minute sitting.
const THINK = Number(__ENV.THINK || 8);
// Multiplies every pause. PACE=0.05 turns a sitting into under a minute for a smoke run.
const PACE = Number(__ENV.PACE || 1);
const RAMP = __ENV.RAMP || "3m";
const BATCH = 10; // the server takes up to 20 answers per save
// Vercel "Protection Bypass for Automation" secret, for protected previews.
const BYPASS = __ENV.VERCEL_BYPASS ? { "x-vercel-protection-bypass": __ENV.VERCEL_BYPASS } : {};
const ANSWER_SETS = JSON.parse(open("./answers.json"));

export const options = {
  scenarios: {
    cohort: {
      executor: "ramping-vus",
      startVUs: 0,
      // A class does not arrive in the same second: 150 students over 3 minutes.
      stages: [
        { duration: RAMP, target: STUDENTS },
        { duration: HOLD, target: STUDENTS },
        { duration: "1m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{kind:page}": ["p(95)<1500"],
    save_ms: ["p(95)<800"],
    submit_ms: ["p(95)<2000"],
    pdf_ms: ["p(95)<4000"],
    checks: ["rate>0.99"],
  },
};

const sleep = (s) => pause(s * PACE);

const saveMs = new Trend("save_ms", true);
const submitMs = new Trend("submit_ms", true);
const pdfMs = new Trend("pdf_ms", true);

function page(path) {
  const res = http.get(`${BASE_URL}${path}`, {
    headers: BYPASS,
    tags: { kind: "page", name: path },
  });
  check(res, { [`${path} 200`]: (r) => r.status === 200 });
  return res;
}

/** Posts the start form the way a browser without JavaScript does (multipart). */
function start(html, email) {
  const doc = parseHTML(html);
  const fields = {};
  doc.find("form input[type=hidden]").each((_, el) => {
    fields[el.attributes().name.value] = el.attributes().value ? el.attributes().value.value : "";
  });
  Object.assign(fields, { email, consent: "on", website: "" });
  const boundary = `----k6${Math.random().toString(16).slice(2)}`;
  const body =
    Object.entries(fields)
      .map(
        ([k, v]) => `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`,
      )
      .join("") + `--${boundary}--\r\n`;
  return http.post(`${BASE_URL}/en/start`, body, {
    headers: { ...BYPASS, "Content-Type": `multipart/form-data; boundary=${boundary}` },
    tags: { kind: "action", name: "start" },
  });
}

/** Calls a server action the way the runner does from the browser. */
function action(id, arg, name) {
  return http.post(`${BASE_URL}/en/test`, JSON.stringify([arg]), {
    headers: {
      ...BYPASS,
      "Next-Action": id,
      Accept: "text/x-component",
      "Content-Type": "text/plain;charset=UTF-8",
    },
    tags: { kind: "action", name },
  });
}

/** Finds the runner's action ids in its JavaScript, once per run. */
export function setup() {
  if (!BASE_URL) fail("Set BASE_URL, for example BASE_URL=https://<preview>.vercel.app");
  if (/medtech-specialization-quiz\.vercel\.app|medtech\.tn/.test(BASE_URL) && !__ENV.ALLOW_PROD) {
    fail("This looks like production. Point BASE_URL at a preview, or set ALLOW_PROD=1.");
  }
  const startPage = page("/en/start");
  const res = start(startPage.body, `load-setup-${Date.now()}@example.test`);
  if (!res.url.endsWith("/en/test")) fail(`start did not reach /en/test (got ${res.url})`);
  const ids = {};
  const scripts = res.body.match(/\/_next\/static\/chunks\/[^"]+\.js/g) || [];
  for (const src of [...new Set(scripts)]) {
    const js =
      http.get(`${BASE_URL}${src}`, { headers: BYPASS, tags: { kind: "asset" } }).body || "";
    for (const m of js.matchAll(/createServerReference\)\("([0-9a-f]+)",[^)]*?"(\w+)"\)/g)) {
      ids[m[2]] = m[1];
    }
  }
  if (!ids.saveAnswers || !ids.submitTest) {
    console.error(`test page ${res.status} ${res.url}, ${scripts.length} scripts`);
    console.error(String(res.body).slice(0, 1500));
    fail(`action ids not found: ${JSON.stringify(ids)}`);
  }
  return ids;
}

export default function (ids) {
  const email = `load-${__VU}-${__ITER}-${Date.now()}@example.test`;
  page("/en");
  sleep(2 + Math.random() * 3);
  const startPage = page("/en/start");
  sleep(5 + Math.random() * 10); // reading the consent text
  const started = start(startPage.body, email);
  if (!check(started, { "start reaches the test": (r) => r.url.endsWith("/en/test") })) return;

  const answers = ANSWER_SETS[__VU % ANSWER_SETS.length];
  const t0 = Date.now();
  for (let i = 0; i < answers.length; i += BATCH) {
    sleep(BATCH * THINK * (0.6 + Math.random() * 0.8));
    const batch = answers.slice(i, i + BATCH).map((a) => ({ ...a, responseMs: THINK * 1000 }));
    const res = action(ids.saveAnswers, { answers: batch, activeMs: Date.now() - t0 }, "save");
    saveMs.add(res.timings.duration);
    check(res, { "save ok": (r) => r.status === 200 && r.body.includes('"ok":true') });
  }

  const submitted = action(ids.submitTest, { activeMs: Date.now() - t0 }, "submit");
  submitMs.add(submitted.timings.duration);
  check(submitted, { "submit ok": (r) => r.status === 200 && r.body.includes('"ok":true') });

  page("/en/report");
  sleep(30 + Math.random() * 60); // reading the report
  const pdf = http.get(`${BASE_URL}/api/report/pdf?locale=en`, {
    headers: BYPASS,
    tags: { kind: "pdf" },
  });
  pdfMs.add(pdf.timings.duration);
  check(pdf, { "pdf ok": (r) => r.status === 200 });
  sleep(10);
}
