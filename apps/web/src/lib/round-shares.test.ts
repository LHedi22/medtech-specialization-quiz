import { describe, expect, it } from "vitest";
import { roundShares } from "./round-shares";

describe("roundShares", () => {
  it("always adds up to 100", () => {
    expect(roundShares({ SE: 31.6, CSE: 36.8, RE: 31.6 })).toEqual({ SE: 32, CSE: 37, RE: 31 });
    for (let i = 0; i < 1000; i++) {
      const a = Math.random() * 100;
      const b = Math.random() * (100 - a);
      const r = roundShares({ SE: a, CSE: b, RE: 100 - a - b });
      expect(r.SE + r.CSE + r.RE).toBe(100);
    }
  });
});
