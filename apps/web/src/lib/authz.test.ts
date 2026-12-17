import { describe, expect, it } from "vitest";
import { authorize, type Actor } from "./authz";
import { isAllowedEmail } from "./email-domain";

const student: Actor = { id: "s1", role: "participant" };
const other: Actor = { id: "s2", role: "participant" };
const legacyStudent: Actor = { id: "s1", role: "student" };
const advisor: Actor = { id: "a1", role: "advisor" };
const dean: Actor = { id: "d1", role: "dean" };
const admin: Actor = { id: "x1", role: "admin" };
const researcher: Actor = { id: "r1", role: "researcher" };

describe("authorize", () => {
  it("denies anonymous users", () => {
    expect(authorize(null, "test:take")).toBe(false);
  });

  it("gives legacy student accounts no access", () => {
    expect(authorize(legacyStudent, "test:take")).toBe(false);
    expect(authorize(legacyStudent, "result:read", { ownerId: "s1" })).toBe(false);
  });

  it("lets a participant read only their own attempt's result", () => {
    expect(authorize(student, "result:read", { ownerId: "s1" })).toBe(true);
    expect(authorize(other, "result:read", { ownerId: "s1" })).toBe(false);
  });

  it("lets an advisor read scores only when shared, personality only when shared in full", () => {
    const scoresOnly = { ownerId: "s1", sharedWith: [{ userId: "a1", scope: "scores" as const }] };
    const full = { ownerId: "s1", sharedWith: [{ userId: "a1", scope: "full" as const }] };
    expect(authorize(advisor, "result:read", { ownerId: "s1" })).toBe(false);
    expect(authorize(advisor, "result:read", scoresOnly)).toBe(true);
    expect(authorize(advisor, "result:read-personality", scoresOnly)).toBe(false);
    expect(authorize(advisor, "result:read-personality", full)).toBe(true);
  });

  it("never lets dean, admin or researcher read an individual result", () => {
    for (const actor of [dean, admin, researcher]) {
      expect(authorize(actor, "result:read", { ownerId: "s1" })).toBe(false);
    }
  });

  it("matches the role table for staff actions", () => {
    expect(authorize(dean, "stats:read")).toBe(true);
    expect(authorize(dean, "models:switch")).toBe(false);
    expect(authorize(admin, "models:switch")).toBe(true);
    expect(authorize(researcher, "research:export")).toBe(true);
    expect(authorize(admin, "research:export")).toBe(false);
    expect(authorize(student, "stats:read")).toBe(false);
    expect(authorize(advisor, "advising:list")).toBe(true);
    expect(authorize(admin, "audit:read")).toBe(true);
    expect(authorize(dean, "audit:read")).toBe(false);
    expect(authorize(advisor, "stats:read")).toBe(false);
  });
});

describe("isAllowedEmail", () => {
  it("allows everything when no domain is configured", () => {
    expect(isAllowedEmail("a@gmail.com", undefined)).toBe(true);
  });
  it("accepts the domain and its subdomains, case-insensitively", () => {
    expect(isAllowedEmail("Ali@SMU.tn", "smu.tn")).toBe(true);
    expect(isAllowedEmail("ali@medtech.smu.tn", "smu.tn")).toBe(true);
  });
  it("rejects look-alike domains", () => {
    expect(isAllowedEmail("ali@notsmu.tn", "smu.tn")).toBe(false);
    expect(isAllowedEmail("ali@smu.tn.evil.com", "smu.tn")).toBe(false);
  });
  it("supports several domains", () => {
    expect(isAllowedEmail("ali@medtech.tn", "smu.tn, medtech.tn")).toBe(true);
  });
});
