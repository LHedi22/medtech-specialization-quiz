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
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "MedTech <no-reply@smu.tn>",
      to: [email],
      subject: `${code} is your MedTech sign-in code`,
      text: `Your sign-in code is ${code}. It expires in 10 minutes.\n\nVotre code de connexion est ${code}. Il expire dans 10 minutes.`,
    }),
  });
  if (!res.ok) throw new Error(`email provider responded ${res.status}`);
}
