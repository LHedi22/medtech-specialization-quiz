import model from "../../../models/share-m0-0.1.0.json" with { type: "json" };
import type { Answers, EngineItem, Instrument, ShareModelM0 } from "./types";

export const MODEL = model as unknown as ShareModelM0;

const tri = (
  id: string,
  scale: Extract<EngineItem, { part: "interests" }>["scale"],
): EngineItem => ({
  id,
  part: "interests",
  format: "tri",
  scale,
});

/** A compact instrument with every format the engine scores. */
export const FIXTURE: Instrument = {
  version: "test",
  items: [
    ...(["R", "I", "A", "S", "E", "C"] as const).flatMap((r) =>
      [1, 2].map((n) => tri(`${r}${n}`, { riasec: r })),
    ),
    ...(["SE", "CSE", "RE"] as const).flatMap((p) =>
      [1, 2].map((n) => tri(`${p}${n}`, { area: p })),
    ),
    ...(["AI", "Cyber", "Robotics", "Cloud"] as const).map((m) => tri(m, { minor: m })),
    {
      id: "s1",
      part: "scenarios",
      format: "pick1",
      options: [
        { id: "a", tags: ["SE"] },
        { id: "b", tags: ["CSE"] },
        { id: "c", tags: ["RE"] },
        { id: "d", tags: ["E", "S"] },
      ],
    },
    {
      id: "s2",
      part: "scenarios",
      format: "rate_set",
      options: [
        { id: "a", tags: ["SE", "A"] },
        { id: "b", tags: ["CSE"] },
        { id: "c", tags: ["RE"] },
      ],
    },
    {
      id: "v1",
      part: "values",
      format: "pick2",
      options: [
        { id: "a", tags: ["SE"] },
        { id: "b", tags: ["CSE"] },
        { id: "c", tags: ["RE"] },
        { id: "d", tags: [] },
      ],
    },
    { id: "b1", part: "personality", format: "likert5", trait: "C", reverse: false },
    { id: "b2", part: "personality", format: "likert5", trait: "C", reverse: true },
    { id: "x1", part: "experience", format: "multi" },
  ],
};

/** Answers that strongly favour one program, with configurable RIASEC. */
export function persona(program: "SE" | "CSE" | "RE", overrides: Answers = {}): Answers {
  const like = (p: string) => (p === program ? 2 : 0);
  const opt = { SE: "a", CSE: "b", RE: "c" }[program];
  return {
    R1: program === "SE" ? 0 : 2,
    R2: program === "SE" ? 1 : 2,
    I1: 2,
    I2: 2,
    A1: program === "SE" ? 2 : 0,
    A2: 1,
    S1: 1,
    S2: 0,
    E1: 1,
    E2: 0,
    C1: 1,
    C2: 2,
    SE1: like("SE"),
    SE2: like("SE"),
    CSE1: like("CSE"),
    CSE2: like("CSE"),
    RE1: like("RE"),
    RE2: like("RE"),
    AI: 2,
    Cyber: 0,
    Robotics: 2,
    Cloud: 0,
    s1: opt,
    s2: { a: program === "SE" ? 5 : 1, b: program === "CSE" ? 5 : 1, c: program === "RE" ? 5 : 1 },
    v1: [opt, "d"],
    b1: 4,
    b2: 2,
    x1: ["a"],
    ...overrides,
  };
}
