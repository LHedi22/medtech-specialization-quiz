import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { softmax } from "./softmax";

describe("softmax", () => {
  it("returns equal shares for equal logits", () => {
    expect(softmax([2, 2, 2])).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });

  it("is stable for large inputs", () => {
    const out = softmax([1000, 1001, 1002]);
    expect(out.every(Number.isFinite)).toBe(true);
  });

  it("rejects a non-positive temperature", () => {
    expect(() => softmax([1, 2], 0)).toThrow(RangeError);
  });

  it("always sums to 1 and preserves order (property)", () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: -50, max: 50, noNaN: true }), { minLength: 1, maxLength: 6 }),
        fc.double({ min: 0.1, max: 10, noNaN: true }),
        (logits, t) => {
          const out = softmax(logits, t);
          const sum = out.reduce((a, b) => a + b, 0);
          expect(sum).toBeCloseTo(1, 9);
          for (let i = 0; i < logits.length; i++) {
            for (let j = 0; j < logits.length; j++) {
              if (logits[i]! > logits[j]!) expect(out[i]!).toBeGreaterThanOrEqual(out[j]!);
            }
          }
        },
      ),
      { numRuns: 2000 },
    );
  });
});
