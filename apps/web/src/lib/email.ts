import "server-only";
import { env } from "./env";

/**
 * Sends the 6-digit sign-in code through Resend's HTTP API.
 * In local development without a key, the code is printed to the server console instead.
 */
export async function sendSignInCode(email: string, code: string): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not configured");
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
export const canSendEmail = () => Boolean(env.RESEND_API_KEY);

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

async function send(message: { to: string; subject: string; text: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "MedTech <no-reply@smu.tn>",
      to: [message.to],
      subject: message.subject,
      text: message.text,
    }),
  });
  if (!res.ok) throw new Error(`email provider responded ${res.status}`);
}
