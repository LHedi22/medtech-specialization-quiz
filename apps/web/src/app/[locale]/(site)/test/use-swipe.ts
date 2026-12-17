"use client";

import { useRef } from "react";

const MIN_DISTANCE = 70; // px, so a tap or a scroll never counts as a swipe
const MAX_SLOPE = 0.6; // vertical movement allowed per horizontal pixel

/** Touch swipe left / right on an element. Mouse and pen are ignored (they have buttons). */
export function useSwipe(onLeft: () => void, onRight: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      const t = e.changedTouches[0];
      start.current = null;
      if (!s || !t) return;
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dy) > Math.abs(dx) * MAX_SLOPE) return;
      if (dx < 0) onLeft();
      else onRight();
    },
  };
}
