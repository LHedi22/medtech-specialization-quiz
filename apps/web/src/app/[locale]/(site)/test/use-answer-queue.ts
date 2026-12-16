"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_BATCH } from "@/lib/test-input";
import { saveAnswers } from "./actions";

type Pending = { itemId: string; value: unknown; responseMs?: number };
export type SaveStatus = "idle" | "saving" | "offline";

const FLUSH_EVERY_MS = 8000;

/**
 * Keeps unsaved answers in localStorage (so a closed tab or lost signal loses nothing) and
 * sends them in batches of 20. Later answers to the same item replace earlier ones.
 */
export function useAnswerQueue(attemptId: string, getActiveMs: () => number) {
  const key = `quiz-pending:${attemptId}`;
  const queue = useRef<Map<string, Pending>>(new Map());
  const inFlight = useRef<Promise<boolean> | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const persist = useCallback(() => {
    try {
      localStorage.setItem(key, JSON.stringify([...queue.current.values()]));
    } catch {
      // Private mode or full storage: answers still go to the server.
    }
  }, [key]);

  const flushOnce = useCallback(async (): Promise<boolean> => {
    while (queue.current.size > 0) {
      const batch = [...queue.current.values()].slice(0, MAX_BATCH);
      setStatus("saving");
      let ok = false;
      try {
        const res = await saveAnswers({ answers: batch, activeMs: Math.round(getActiveMs()) });
        ok = res.ok || res.error === "invalid"; // invalid answers are dropped, not retried forever
        if (!res.ok && res.error !== "invalid") {
          setStatus("offline");
          return false;
        }
      } catch {
        setStatus("offline");
        return false;
      }
      if (ok) {
        for (const a of batch) {
          // Only drop it if it was not changed again while saving.
          if (queue.current.get(a.itemId) === a) queue.current.delete(a.itemId);
        }
        persist();
      }
    }
    setStatus("idle");
    return true;
  }, [getActiveMs, persist]);

  const flush = useCallback(async () => {
    while (inFlight.current) await inFlight.current;
    inFlight.current = flushOnce().finally(() => (inFlight.current = null));
    return inFlight.current;
  }, [flushOnce]);

  const push = useCallback(
    (a: Pending) => {
      queue.current.delete(a.itemId);
      queue.current.set(a.itemId, a);
      persist();
      if (queue.current.size >= MAX_BATCH) void flush();
    },
    [flush, persist],
  );

  /** Answers saved on this device but not yet on the server, from an earlier visit. */
  const restore = useCallback((): Record<string, unknown> => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "[]") as Pending[];
      for (const a of saved) queue.current.set(a.itemId, a);
      return Object.fromEntries(saved.map((a) => [a.itemId, a.value]));
    } catch {
      return {};
    }
  }, [key]);

  useEffect(() => {
    const timer = setInterval(() => void flush(), FLUSH_EVERY_MS);
    const onHide = () => document.visibilityState === "hidden" && void flush();
    const onOnline = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", onOnline);
    };
  }, [flush]);

  const clear = useCallback(() => {
    queue.current.clear();
    try {
      localStorage.removeItem(key);
    } catch {}
  }, [key]);

  return { push, flush, restore, clear, status };
}
