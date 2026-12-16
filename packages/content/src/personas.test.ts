/**
 * Golden personas on the real instrument and the live-candidate model. Each one is a student
 * profile the psychologist and Hedi can read and check: if a change to items, weights or the
 * engine moves one of these results, the test makes it visible.
 */
import {
  score,
  type Answers,
  type Instrument as EngineInstrument,
  type Program,
} from "@quiz/engine";
import model from "../../../models/share-m0-0.1.0.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import { CURRENT_INSTRUMENT } from "./index";

const items = CURRENT_INSTRUMENT.items;
type Taste = {
  riasec?: Partial<Record<string, 0 | 1 | 2>>;
  programs: Partial<Record<Program, 0 | 1 | 2>>;
  minors?: Partial<Record<string, 0 | 1 | 2>>;
};

/** Builds full answers from a taste profile: how much the student likes each RIASEC type and program. */
function answersFor(t: Taste): Answers {
  const a: Record<string, unknown> = {};
  const like = (p: Program) => t.programs[p] ?? 0;
  let turn = 0; // rotates tie-breaks so a student who likes two programs equally doesn't always pick the first
  const best = <O extends { id: string }>(opts: readonly O[], value: (o: O) => number, n: number) =>
    opts
      .map((o, i) => ({ o, v: value(o), tie: (i + turn) % opts.length }))
      .sort((x, y) => y.v - x.v || x.tie - y.tie)
      .slice(0, n)
      .map((x) => x.o.id);
  for (const item of items) {
    switch (item.part) {
      case "interests": {
        const s = item.scale;
        a[item.id] =
          "riasec" in s
            ? (t.riasec?.[s.riasec] ?? 1)
            : "area" in s
              ? like(s.area)
              : (t.minors?.[s.minor] ?? 1);
        break;
      }
      case "scenarios": {
        const rank = (tags: readonly string[]) =>
          Math.max(
            0,
            ...tags.map((g) =>
              g === "SE" || g === "CSE" || g === "RE" ? like(g) : (t.riasec?.[g] ?? 1) - 0.5,
            ),
          );
        if (item.format === "pick1") {
          a[item.id] = best(item.options, (o) => rank(o.tags), 1)[0];
          turn++;
        } else {
          a[item.id] = Object.fromEntries(
            item.options.map((o) => [o.id, 1 + Math.round(rank(o.tags) * 2)]),
          );
        }
        break;
      }
      case "values":
        a[item.id] = best(
          item.options,
          (o) => Math.max(0, ...o.tags.map((g) => like(g as Program))),
          2,
        );
        turn++;
        break;
      case "personality":
        a[item.id] = 3 + ((item.id.charCodeAt(3) + item.id.charCodeAt(2)) % 3) - 1; // varied, not straight-lined
        break;
      default:
        break;
    }
  }
  return a as Answers;
}

const run = (t: Taste) =>
  score(
    CURRENT_INSTRUMENT as unknown as EngineInstrument,
    { answers: answersFor(t), activeMs: 15 * 60_000, seed: 7 },
    model as never,
  );

describe("golden personas", () => {
  it("Amira, builds apps and games: Software first, AI or Cyber minor", () => {
    const r = run({
      riasec: { I: 2, A: 2, C: 1, R: 0 },
      programs: { SE: 2, CSE: 1, RE: 0 },
      minors: { AI: 2, Cyber: 1 },
    });
    expect(r.ranking[0]).toBe("SE");
    expect(r.shares.SE).toBeGreaterThan(45);
    expect(r.minors).toEqual(["AI"]);
    expect(r.flags).toEqual([]);
  });

  it("Youssef, Arduino and drones: Computer Systems first, Robotics minor", () => {
    const r = run({
      riasec: { R: 2, I: 2, A: 0 },
      programs: { SE: 1, CSE: 2, RE: 0 },
      minors: { Robotics: 2, Cloud: 0 },
    });
    expect(r.ranking[0]).toBe("CSE");
    expect(r.minors).toEqual(["Robotics"]);
    expect(r.engineeringInterest.level).not.toBe("low");
  });

  it("Salma, climate and solar: Renewable Energy first, no minor yet", () => {
    const r = run({ riasec: { R: 2, I: 1, S: 2 }, programs: { SE: 0, CSE: 1, RE: 2 } });
    expect(r.ranking[0]).toBe("RE");
    expect(r.shares.RE).toBeGreaterThan(45);
    expect(r.minors).toEqual([]);
  });

  it("Karim, likes software and hardware equally: a close call between SE and CSE", () => {
    const r = run({ riasec: { R: 1, I: 2 }, programs: { SE: 2, CSE: 2, RE: 0 } });
    expect(r.ranking.slice(0, 2).sort()).toEqual(["CSE", "SE"]);
    expect(r.special.closeCall).toBe(true);
    expect(r.shares.RE).toBeLessThan(25);
  });

  it("Ines, mildly interested in everything: a flat profile", () => {
    const r = run({ riasec: { R: 1, I: 1 }, programs: { SE: 1, CSE: 1, RE: 1 } });
    expect(r.special.flat).toBe(true);
    expect(r.engineeringInterest.level).toBe("medium");
  });

  it("Omar, drawn to business and people, not engineering: low interest leads the report", () => {
    const r = run({ riasec: { R: 0, I: 0, A: 1, S: 2, E: 2 }, programs: { SE: 0, CSE: 0, RE: 0 } });
    expect(r.engineeringInterest.level).toBe("low");
    expect(r.special.lowInterest).toBe(true);
  });
});
