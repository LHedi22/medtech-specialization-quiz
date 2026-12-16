import { createHash } from "node:crypto";
import draft from "../instruments/0.1.0-draft.json" with { type: "json" };
import { Instrument } from "./schema";

export * from "./schema";

/** The instrument version new attempts use. Bump only with a new file; live files never change. */
export const CURRENT_INSTRUMENT = Instrument.parse(draft);

/** Stable checksum stored with instrument_version, so any edit to a published file is detected. */
export function instrumentChecksum(instrument: Instrument): string {
  return createHash("sha256").update(JSON.stringify(instrument)).digest("hex");
}

/** Items in one language, without hidden tags: what the client may receive. */
export function publicItems(instrument: Instrument, locale: "en" | "fr") {
  return instrument.items.map((item) => ({
    id: item.id,
    part: item.part,
    format: item.format,
    text: item.text[locale],
    options:
      "options" in item && item.options
        ? item.options.map((o) => ({ id: o.id, text: o.text[locale] }))
        : undefined,
  }));
}
