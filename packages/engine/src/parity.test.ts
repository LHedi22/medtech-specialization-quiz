import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parityCases } from "./parity";
import { MODEL } from "./test-fixtures";

describe("parity fixtures", () => {
  it("ml/fixtures/m0-parity.json matches the current engine (run `pnpm parity:write` after engine changes)", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../../ml/fixtures/m0-parity.json", import.meta.url), "utf8"),
    );
    expect(file).toEqual(parityCases(MODEL));
  });
});
