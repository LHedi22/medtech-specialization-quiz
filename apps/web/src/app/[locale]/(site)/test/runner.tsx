"use client";

import type { RunnerView } from "@quiz/content";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useRouter } from "@/i18n/navigation";
import { submitTest } from "./actions";
import { isComplete, Question, singleOptions, type Value } from "./question";
import { useAnswerQueue } from "./use-answer-queue";
import { useSwipe } from "./use-swipe";

const ADVANCE_MS = 180;
/** A tap this soon after moving on by itself is the tail of a double tap on the previous question. */
const GHOST_TAP_MS = 350;

/** Active time: counts only while the page is visible. */
function useActiveTime(startMs: number) {
  const total = useRef(startMs);
  const since = useRef<number | null>(null);
  useEffect(() => {
    const tick = () => {
      if (since.current !== null) total.current += performance.now() - since.current;
      since.current = document.visibilityState === "visible" ? performance.now() : null;
    };
    since.current = document.visibilityState === "visible" ? performance.now() : null;
    document.addEventListener("visibilitychange", tick);
    return () => document.removeEventListener("visibilitychange", tick);
  }, []);
  return useCallback(
    () => total.current + (since.current !== null ? performance.now() - since.current : 0),
    [],
  );
}

export function Runner({
  attemptId,
  view,
  saved,
  activeMs,
}: {
  attemptId: string;
  view: RunnerView;
  saved: Record<string, unknown>;
  activeMs: number;
}) {
  const t = useTranslations("test");
  const locale = useLocale() as "en" | "fr";
  const router = useRouter();
  const getActiveMs = useActiveTime(activeMs);
  const queue = useAnswerQueue(attemptId, getActiveMs);
  const { items, parts, scales } = view;

  const [answers, setAnswers] = useState<Record<string, Value>>(
    () => saved as Record<string, Value>,
  );
  const firstOpen = (a: Record<string, Value>) => {
    const i = items.findIndex((item) => !isComplete(item, a[item.id]));
    return i === -1 ? items.length : i;
  };
  const [index, setIndex] = useState(() => firstOpen(answers));
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const shownAt = useRef(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const autoAdvancedAt = useRef(-Infinity);

  // Merge answers this device saved but the server never received.
  useEffect(() => {
    const local = queue.restore() as Record<string, Value>;
    if (Object.keys(local).length === 0) return;
    // Syncing from localStorage, an external store that only exists after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswers((a) => {
      const merged = { ...a, ...local };
      setIndex(firstOpen(merged));
      return merged;
    });
    void queue.flush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    shownAt.current = performance.now();
    document.getElementById("question")?.focus({ preventScroll: true });
    // Bring the progress bar and question to the top, past the banner and page padding.
    document.getElementById("runner")?.scrollIntoView({ block: "start" });
  }, [index]);

  const item = items[index];
  const part = item ? parts.find((p) => p.id === item.part) : undefined;
  const partIndex = part ? parts.indexOf(part) : parts.length - 1;
  const inPart = item
    ? items.filter((i) => i.part === item.part).findIndex((i) => i.id === item.id)
    : 0;

  const progress = useMemo(
    () =>
      parts.map((p) => ({
        total: p.count,
        done: items.filter((i) => i.part === p.id && isComplete(i, answers[i.id])).length,
      })),
    [parts, items, answers],
  );

  const go = useCallback(
    (to: number) => {
      clearTimeout(advanceTimer.current);
      const next = Math.max(0, Math.min(items.length, to));
      if (items[next]?.part !== items[index]?.part) void queue.flush(); // save at part boundaries
      setIndex(next);
    },
    [index, items, queue],
  );

  const answer = useCallback(
    (value: Value, done: boolean, fromKey = false) => {
      if (!item) return;
      // A second tap of a double tap lands on the next question: ignore it.
      if (done && !fromKey && performance.now() - autoAdvancedAt.current < GHOST_TAP_MS) return;
      setAnswers((a) => ({ ...a, [item.id]: value }));
      if (isComplete(item, value)) {
        queue.push({
          itemId: item.id,
          value,
          responseMs: Math.round(performance.now() - shownAt.current),
        });
      }
      if (done) {
        clearTimeout(advanceTimer.current);
        advanceTimer.current = setTimeout(() => {
          autoAdvancedAt.current = performance.now();
          go(index + 1);
        }, ADVANCE_MS);
      }
    },
    [item, index, go, queue],
  );

  // Swipe left for the next question (once answered), right to go back.
  const swipe = useSwipe(
    () => {
      if (item && isComplete(item, answers[item.id])) go(index + 1);
    },
    () => go(index - 1),
  );

  // Keyboard: 1-9 pick, arrows move, Enter continues.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // Inside an answer group, arrows move between options (handled by the group).
      if ((e.target as HTMLElement).closest?.('[role="radiogroup"],[role="group"]')) {
        if (e.key.startsWith("Arrow")) return;
      }
      if (e.key === "ArrowLeft") return go(index - 1);
      if (
        (e.key === "ArrowRight" || e.key === "Enter") &&
        item &&
        isComplete(item, answers[item.id])
      ) {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "BUTTON") return;
        return go(index + 1);
      }
      const n = Number(e.key);
      if (!item || !Number.isInteger(n) || n < 1) return;
      const single = singleOptions(item, scales);
      if (single?.[n - 1]) return answer(single[n - 1]!.value, true, true);
      if ((item.format === "pick2" || item.format === "multi") && item.options?.[n - 1]) {
        const id = item.options[n - 1]!.id;
        const picked = (answers[item.id] as string[] | undefined) ?? [];
        const max = item.format === "pick2" ? 2 : Infinity;
        const next = picked.includes(id)
          ? picked.filter((p) => p !== id)
          : picked.length < max
            ? [...picked, id]
            : picked;
        answer(next, false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, answers, go, index, item, scales]);

  const submit = () =>
    startSubmit(async () => {
      setSubmitError(null);
      const saved = await queue.flush();
      if (!saved) return setSubmitError(t("offline"));
      let res;
      try {
        res = await submitTest({ activeMs: Math.round(getActiveMs()), locale });
      } catch {
        return setSubmitError(t("offline")); // network dropped between the save and the submit
      }
      if (res.ok || res.error === "closed") {
        queue.clear();
        router.replace("/report");
        return;
      }
      if (res.error === "incomplete" && res.missing?.length) {
        const first = items.findIndex((i) => res.missing!.includes(i.id));
        if (first >= 0) return go(first);
      }
      setSubmitError(t("errors.generic"));
    });

  const header = (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-12 items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          className="-ml-3 inline-flex min-h-12 items-center gap-2 px-3 font-semibold text-navy disabled:invisible"
        >
          <ArrowLeft />
          {t("back")}
        </button>
        <span className="text-sm font-medium text-muted" role="status" aria-live="polite">
          {queue.status === "offline" ? t("offline") : queue.status === "saving" ? t("saving") : ""}
        </span>
      </div>
      <ProgressBar parts={progress} label={t("progressLabel")} />
    </div>
  );

  if (!item) {
    return (
      <div id="runner" className="flex scroll-mt-20 flex-col gap-8">
        {header}
        <div className="flex animate-rise flex-col gap-4 pt-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xs bg-green text-white">
            <Check width={26} height={26} />
          </span>
          <h1 id="question" tabIndex={-1} className="text-3xl outline-none sm:text-4xl">
            {t("finishTitle")}
          </h1>
          <p className="leading-relaxed text-muted">{t("finishBody")}</p>
        </div>
        {submitError && (
          <p role="alert" className="text-sm font-medium text-danger">
            {submitError}
          </p>
        )}
        <Button variant="cta" onClick={submit} disabled={submitting}>
          {submitting ? t("submitting") : t("submit")}
          <ArrowRight />
        </Button>
      </div>
    );
  }

  const complete = isComplete(item, answers[item.id]);
  // "None of these" is a valid answer to a multi-select: moving on records an empty choice.
  const canNext = complete || item.format === "multi";
  const next = () => {
    if (!complete && item.format === "multi") answer([], false);
    go(index + 1);
  };
  return (
    <div id="runner" className="flex scroll-mt-20 flex-col gap-8">
      {header}
      <div key={item.id} className="flex animate-rise touch-pan-y flex-col gap-6" {...swipe}>
        <div className="flex flex-col gap-3">
          <Eyebrow>
            {t("partLabel", { n: partIndex + 1, total: parts.length, title: part?.title ?? "" })}
          </Eyebrow>
          {part?.prompt && <p className="text-sm font-medium text-muted">{part.prompt}</p>}
          <h1
            id="question"
            tabIndex={-1}
            className="text-2xl leading-snug outline-none sm:text-3xl"
            aria-describedby="question-count"
          >
            {item.text}
          </h1>
          <p id="question-count" className="text-sm text-muted">
            {t("questionOf", { n: inPart + 1, total: part?.count ?? 0 })}
          </p>
        </div>
        <Question
          item={item}
          scales={scales}
          value={answers[item.id]}
          onChange={answer}
          labelledBy="question"
        />
        <Button onClick={next} disabled={!canNext} className="self-stretch sm:self-end">
          {t("next")}
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
