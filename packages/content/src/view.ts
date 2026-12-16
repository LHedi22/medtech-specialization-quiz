import type { Instrument, Item } from "./schema";
import { testPlan } from "./plan";

/** What the test screen receives: one language, plan order, and nothing that reveals scoring. */
export type RunnerItem = {
  id: string;
  part: Item["part"];
  format: Item["format"];
  text: string;
  options?: { id: string; text: string }[];
  /** Low and high labels for a 1-5 scale. */
  anchors?: [string, string];
};
export type RunnerPart = { id: string; title: string; prompt?: string; count: number };
export type RunnerView = {
  version: string;
  parts: RunnerPart[];
  items: RunnerItem[];
  scales: { tri: string[]; likert5: string[]; rate: string[] };
};

export function runnerView(instrument: Instrument, seed: number, locale: "en" | "fr"): RunnerView {
  const items = testPlan(instrument, seed).map((item): RunnerItem => {
    const view: RunnerItem = {
      id: item.id,
      part: item.part,
      format: item.format,
      text: item.text[locale],
    };
    if ("options" in item && item.options) {
      view.options = item.options.map((o) => ({ id: o.id, text: o.text[locale] }));
    }
    if ("anchors" in item && item.anchors) {
      const [low = "", high = ""] = item.anchors[locale].split("|");
      view.anchors = [low, high];
    }
    return view;
  });
  const labels = (key: string) =>
    instrument.scales[key]?.options.map((o) => o[locale]) ?? ([] as string[]);
  return {
    version: instrument.version,
    parts: instrument.parts.map((p) => ({
      id: p.id,
      title: p.title[locale],
      prompt: p.prompt?.[locale],
      count: items.filter((i) => i.part === p.id).length,
    })),
    items,
    scales: { tri: labels("tri"), likert5: labels("likert5"), rate: labels("rate") },
  };
}
