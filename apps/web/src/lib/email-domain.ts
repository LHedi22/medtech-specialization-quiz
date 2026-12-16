/** True when the email belongs to one of the allowed domains (comma-separated). No domain set = allow all (local dev). */
export function isAllowedEmail(email: string, allowed: string | undefined): boolean {
  if (!allowed) return true;
  const domain = email.trim().toLowerCase().split("@").pop() ?? "";
  return allowed
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean)
    .some((d) => domain === d || domain.endsWith(`.${d}`));
}
