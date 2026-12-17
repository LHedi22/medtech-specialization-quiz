import "server-only";
import { env } from "./env";

/**
 * Sends the 6-digit sign-in code through Resend's HTTP API.
 * In local development without a key, the code is printed to the server console instead.
 */
export async function sendSignInCode(email: string, code: string): Promise<void> {
  if (!canSendEmail()) {
    if (process.env.NODE_ENV === "production") throw new Error("no email provider is configured");
    console.info(`[dev] sign-in code: ${code}`);
    return;
  }
  await send({
    to: email,
    subject: `${code} is your MedTech sign-in code`,
    text: `Your sign-in code is ${code}. It expires in 10 minutes.\n\nVotre code de connexion est ${code}. Il expire dans 10 minutes.`,
  });
}

/** True when real emails can go out. Jobs that only send email skip their run otherwise. */
export const canSendEmail = () => Boolean(env.RESEND_API_KEY || env.SMTP_URL);

/** The one-year follow-up: one question, one link. Bilingual so the locale never blocks it. */
export async function sendFollowup(email: string, link: string): Promise<void> {
  await send({
    to: email,
    subject: "One question, one year later / Une question, un an après",
    text: [
      "A year ago you took the MedTech specialization questionnaire and agreed to one follow-up email.",
      "Which program did you choose? One tap, and that's all: we will not write again.",
      link,
      "",
      "Il y a un an, vous avez répondu au questionnaire de spécialisation MedTech et accepté un e-mail de suivi.",
      "Quelle filière avez-vous choisie ? Un clic, et c'est tout : nous ne vous écrirons plus.",
      link,
    ].join("\n"),
  });
}

/** The student's report, as a PDF attachment. */
export async function sendReport(
  email: string,
  content: { subject: string; text: string; attachment: { filename: string; content: Buffer } },
): Promise<void> {
  await send({
    to: email,
    subject: content.subject,
    text: content.text,
    attachments: [content.attachment],
  });
}

type Message = {
  to: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
};

/** Sender: EMAIL_FROM, else the SMTP mailbox itself, as "MedTech Orientation (no reply)". */
function sender(): string {
  if (env.EMAIL_FROM) return env.EMAIL_FROM;
  const user = env.SMTP_URL ? decodeURIComponent(new URL(env.SMTP_URL).username) : "";
  if (user.includes("@")) return `"MedTech Orientation (no reply)" <${user}>`;
  return "MedTech <no-reply@smu.tn>";
}

type Transport = ReturnType<typeof import("nodemailer").createTransport>;
let transport: Promise<Transport> | undefined;

/**
 * One pooled SMTP connection set per instance. Gmail refuses many simultaneous connections, so
 * a burst of submits shares at most 3, and a hung server fails fast instead of holding the
 * function until it times out.
 */
function smtp(url: string): Promise<Transport> {
  transport ??= import("nodemailer").then(({ createTransport }) =>
    createTransport({
      url,
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
    }),
  );
  return transport;
}

async function send(message: Message) {
  if (env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: sender(),
        to: [message.to],
        subject: message.subject,
        text: message.text,
        attachments: message.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
        })),
      }),
    });
    if (!res.ok) throw new Error(`email provider responded ${res.status}`);
    return;
  }
  if (!env.SMTP_URL) throw new Error("no email provider is configured");
  await (
    await smtp(env.SMTP_URL)
  ).sendMail({
    from: sender(),
    to: message.to,
    subject: message.subject,
    text: message.text,
    attachments: message.attachments,
    headers: { "Auto-Submitted": "auto-generated" },
  });
}
