import { createHash } from "node:crypto";
import draft from "../instruments/0.1.0-draft.json" with { type: "json" };
import occupations from "../occupations/0.1.0-draft.json" with { type: "json" };
import bank from "../report/0.1.0-draft.json" with { type: "json" };
import { Occupations, ReportBank } from "./report-schema";
import { Instrument } from "./schema";

export * from "./schema";
export * from "./report-schema";
export { answerSchema, isValidAnswer } from "./answers";
export { testPlan } from "./plan";
export { runnerView, type RunnerItem, type RunnerPart, type RunnerView } from "./view";
export { CURRENT_MODEL } from "./model";

/** The instrument version new attempts use. Bump only with a new file; live files never change. */
export const CURRENT_INSTRUMENT = Instrument.parse(draft);

/** Every instrument an attempt can refer to, by version. Old versions stay for old attempts. */
const INSTRUMENTS: Record<string, Instrument> = {
  [CURRENT_INSTRUMENT.version]: CURRENT_INSTRUMENT,
};
export function instrumentByVersion(version: string): Instrument | undefined {
  return INSTRUMENTS[version];
}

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

/** Report sentences and the occupation list new reports are built from. */
export const CURRENT_REPORT_BANK = ReportBank.parse(bank);
export const CURRENT_OCCUPATIONS = Occupations.parse(occupations);
