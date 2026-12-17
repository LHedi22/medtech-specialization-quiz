import { describe, expect, it } from "vitest";
import { securityHeaders } from "./security-headers";

const get = (h: { key: string; value: string }[], key: string) =>
  h.find((x) => x.key === key)?.value;

describe("securityHeaders", () => {
  it("locks down production", () => {
    const h = securityHeaders();
    const csp = get(h, "Content-Security-Policy")!;
    for (const d of [
      "default-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "frame-src 'none'",
      "upgrade-insecure-requests",
    ]) {
      expect(csp).toContain(d);
    }
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("vercel.live");
    expect(get(h, "X-Frame-Options")).toBe("DENY");
    expect(get(h, "X-Content-Type-Options")).toBe("nosniff");
    expect(get(h, "Strict-Transport-Security")).toMatch(/max-age=\d{8}/);
  });

  it("only allows the Vercel toolbar on previews, and eval only in dev", () => {
    expect(get(securityHeaders({ isPreview: true }), "Content-Security-Policy")).toContain(
      "https://vercel.live",
    );
    expect(get(securityHeaders({ isDev: true }), "Content-Security-Policy")).toContain(
      "'unsafe-eval'",
    );
  });
});
