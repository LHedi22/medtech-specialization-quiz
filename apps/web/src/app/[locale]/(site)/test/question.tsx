"use client";

import type { RunnerItem, RunnerView } from "@quiz/content";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

export type Value = number | string | string[] | Record<string, number>;

const choice =
  "flex min-h-12 w-full items-center gap-3 rounded-xs px-4 py-3 text-left text-base font-medium ring-1 ring-inset transition-colors duration-150";
const idle = "bg-white text-ink ring-line hover:bg-mist";
const active = "bg-teal text-white ring-teal";

function Key({ n, on }: { n: number; on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "hidden h-6 w-6 shrink-0 items-center justify-center rounded-xs text-xs font-bold sm:inline-flex",
        on ? "bg-white/20 text-white" : "bg-mist text-muted",
      )}
    >
      {n}
    </span>
  );
}

/** Options for a single answer as {value, label}, in on-screen order (keys 1..n). */
export function singleOptions(item: RunnerItem, scales: RunnerView["scales"]) {
  switch (item.format) {
    case "tri":
      return scales.tri.map((label, i) => ({ value: i as Value, label }));
    case "likert5":
      return scales.likert5.map((label, i) => ({ value: (i + 1) as Value, label }));
    case "scale5":
      return [1, 2, 3, 4, 5].map((n) => ({
        value: n as Value,
        label:
          n === 1 && item.anchors
            ? `1 · ${item.anchors[0]}`
            : n === 5 && item.anchors
              ? `5 · ${item.anchors[1]}`
              : String(n),
      }));
    case "pick1":
    case "select":
      return (item.options ?? []).map((o) => ({ value: o.id as Value, label: o.text }));
    default:
      return null;
  }
}

export function isComplete(item: RunnerItem, value: Value | undefined): boolean {
  if (value === undefined) return false;
  if (item.format === "pick2") return Array.isArray(value) && value.length === 2;
  if (item.format === "multi") return Array.isArray(value);
  if (item.format === "rate_set") {
    return (item.options ?? []).every(
      (o) => typeof (value as Record<string, number>)[o.id] === "number",
    );
  }
  return true;
}

/** Arrow keys move focus between the options of a group (they never change the question). */
function onGroupKeys(e: React.KeyboardEvent<HTMLDivElement>) {
  const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const last = buttons.length - 1;
  const to =
    e.key === "Home"
      ? 0
      : e.key === "End"
        ? last
        : e.key === "ArrowDown" || e.key === "ArrowRight"
          ? Math.min(last, at + 1)
          : Math.max(0, at - 1);
  buttons[to]?.focus();
}

/** One tab stop per radio group: the checked option, or the first when none is checked. */
const roving = (on: boolean, i: number, anyOn: boolean) => (on || (!anyOn && i === 0) ? 0 : -1);

export function Question({
  item,
  scales,
  value,
  onChange,
  labelledBy,
}: {
  item: RunnerItem;
  scales: RunnerView["scales"];
  value: Value | undefined;
  onChange: (value: Value, done: boolean) => void;
  labelledBy: string;
}) {
  const t = useTranslations("test");
  const single = singleOptions(item, scales);

  if (single) {
    return (
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        onKeyDown={onGroupKeys}
        className="flex flex-col gap-2.5"
      >
        {single.map((o, i) => {
          const on = value === o.value;
          const anyOn = single.some((x) => x.value === value);
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={roving(on, i, anyOn)}
              onClick={() => onChange(o.value, true)}
              className={cn(choice, on ? active : idle)}
            >
              <Key n={i + 1} on={on} />
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (item.format === "pick2" || item.format === "multi") {
    const picked = Array.isArray(value) ? value : [];
    const max = item.format === "pick2" ? 2 : Infinity;
    const toggle = (id: string) => {
      const next = picked.includes(id)
        ? picked.filter((p) => p !== id)
        : picked.length < max
          ? [...picked, id]
          : picked;
      onChange(next, false);
    };
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          {item.format === "pick2" ? t("pick2Hint") : t("multiHint")}
        </p>
        <div
          role="group"
          aria-labelledby={labelledBy}
          onKeyDown={onGroupKeys}
          className="flex flex-col gap-2.5"
        >
          {(item.options ?? []).map((o, i) => {
            const on = picked.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(o.id)}
                className={cn(choice, on ? active : idle)}
              >
                <Key n={i + 1} on={on} />
                {o.text}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // rate_set: each option rated 1-5 on the "rate" scale.
  const ratings = (
    value && typeof value === "object" && !Array.isArray(value) ? value : {}
  ) as Record<string, number>;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted">
        {t("rateHint", { low: scales.rate[0] ?? "", high: scales.rate[4] ?? "" })}
      </p>
      {(item.options ?? []).map((o) => (
        <div key={o.id} className="flex flex-col gap-2">
          <p id={`${item.id}-${o.id}`} className="font-semibold text-navy">
            {o.text}
          </p>
          <div
            role="radiogroup"
            aria-labelledby={`${item.id}-${o.id}`}
            onKeyDown={onGroupKeys}
            className="grid grid-cols-5 gap-1.5"
          >
            {[1, 2, 3, 4, 5].map((n) => {
              const on = ratings[o.id] === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={roving(on, n - 1, ratings[o.id] !== undefined)}
                  aria-label={`${n} · ${scales.rate[n - 1] ?? ""}`}
                  onClick={() => onChange({ ...ratings, [o.id]: n }, false)}
                  className={cn(
                    "min-h-12 rounded-xs text-base font-semibold ring-1 transition-colors ring-inset",
                    on ? active : idle,
                  )}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
