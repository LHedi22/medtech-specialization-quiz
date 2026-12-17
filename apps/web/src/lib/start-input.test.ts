import { describe, expect, it } from "vitest";
import { StartInput, startError } from "./start-input";

const ok = { email: "  Amira.B@Gmail.com ", consent: "on", locale: "en", website: "" };

describe("StartInput", () => {
  it("accepts any email domain and normalises it", () => {
    const parsed = StartInput.parse(ok);
    expect(parsed.email).toBe("amira.b@gmail.com");
    expect(StartInput.safeParse({ ...ok, email: "x@medtech.tn" }).success).toBe(true);
  });

  it("rejects a malformed email", () => {
    for (const email of [
      "",
      "amira",
      "amira@",
      "a b@c.tn",
      `${"a".repeat(250)}@c.tn`,
      "amira@gmail",
      "a@b",
      `${"a".repeat(65)}@c.tn`,
    ]) {
      const res = StartInput.safeParse({ ...ok, email });
      expect(res.success).toBe(false);
      if (!res.success) expect(startError(res.error)).toBe("email");
    }
  });

  it("treats research and contact as optional opt-ins", () => {
    expect(StartInput.parse(ok)).toMatchObject({ research: "off", contact: "off" });
    expect(StartInput.parse({ ...ok, research: "on" }).research).toBe("on");
    expect(StartInput.safeParse({ ...ok, contact: "yes" }).success).toBe(false);
  });

  it("requires consent", () => {
    const res = StartInput.safeParse({ ...ok, consent: undefined });
    expect(res.success).toBe(false);
    if (!res.success) expect(startError(res.error)).toBe("consent");
  });

  it("rejects bots that fill the honeypot and unknown locales", () => {
    expect(StartInput.safeParse({ ...ok, website: "spam.example" }).success).toBe(false);
    expect(StartInput.safeParse({ ...ok, locale: "de" }).success).toBe(false);
  });
});
