import { describe, expect, it } from "vitest";
import { CURRENT_OCCUPATIONS, CURRENT_REPORT_BANK } from "./index";

/** Every {slot} in a sentence, so EN and FR can be compared. */
const slots = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

function walk(node: unknown, path: string, out: { path: string; en: string; fr: string }[]) {
  if (node && typeof node === "object" && "en" in node && "fr" in node) {
    const n = node as { en: string; fr: string };
    out.push({ path, en: n.en, fr: n.fr });
    return;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`, out);
  }
}

describe("report bank", () => {
  const all: { path: string; en: string; fr: string }[] = [];
  walk(CURRENT_REPORT_BANK, "bank", all);

  it("has every sentence in both languages with the same slots", () => {
    expect(all.length).toBeGreaterThan(80);
    for (const s of all) {
      expect(s.en.trim(), s.path).not.toBe("");
      expect(s.fr.trim(), s.path).not.toBe("");
      expect(slots(s.fr), s.path).toEqual(slots(s.en));
    }
  });

  it("never talks about chance of success or ability", () => {
    for (const s of all) {
      if (s.path.endsWith("notChance") || s.path.endsWith("disclaimer")) continue;
      expect(s.en.toLowerCase(), s.path).not.toMatch(/chance of success|probability|aptitude/);
    }
  });

  it("explains every scored feature in the why block", () => {
    const keys = Object.keys(CURRENT_REPORT_BANK.why.features);
    for (const f of ["R", "I", "A", "S", "E", "C"]) expect(keys).toContain(f);
    for (const p of ["SE", "CSE", "RE"]) {
      for (const b of ["area", "scen", "val"]) expect(keys).toContain(`${b}_${p}`);
    }
  });
});

describe("occupations", () => {
  it("covers each program with at least five roles and has cross-program roles", () => {
    const list = CURRENT_OCCUPATIONS.occupations;
    for (const p of ["SE", "CSE", "RE"] as const) {
      expect(list.filter((o) => !o.cross && o.programs.includes(p)).length).toBeGreaterThanOrEqual(
        5,
      );
    }
    expect(list.filter((o) => o.cross).length).toBeGreaterThanOrEqual(5);
    expect(new Set(list.map((o) => o.id)).size).toBe(list.length);
  });

  it("profiles follow their Holland code", () => {
    for (const o of CURRENT_OCCUPATIONS.occupations) {
      const top = (Object.entries(o.profile) as [string, number][])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k]) => k)
        .join("");
      expect(top, o.id).toBe(o.code);
    }
  });
});
