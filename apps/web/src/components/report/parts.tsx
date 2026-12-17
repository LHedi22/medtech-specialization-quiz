import type { Line } from "@quiz/report";
import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/lib/cn";

/** One numbered report section with the smu.tn eyebrow rule. */
export function Section({
  id,
  n,
  title,
  intro,
  children,
  className,
}: {
  id: string;
  n: number;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("flex scroll-mt-24 flex-col gap-5 border-t border-line pt-10", className)}
    >
      <div className="flex flex-col gap-3">
        <Eyebrow>{String(n).padStart(2, "0")}</Eyebrow>
        <h2 id={`${id}-title`} className="text-2xl sm:text-3xl">
          {title}
        </h2>
        {intro && <div className="max-w-2xl leading-relaxed text-muted">{intro}</div>}
      </div>
      {children}
    </section>
  );
}

/** A sentence followed by its research/advice marker. */
export function Marked({
  line,
  markers,
  className,
}: {
  line: Line;
  markers: { research: string; advice: string };
  className?: string;
}) {
  return (
    <span className={className}>
      {line.text}
      {line.marker && (
        <span
          className={cn(
            "ml-2 inline-block rounded-xs px-1.5 py-0.5 align-[0.1em] text-[0.68rem] font-bold tracking-wider uppercase",
            line.marker === "research" ? "bg-teal/10 text-teal-700" : "bg-orange/15 text-navy",
          )}
        >
          {markers[line.marker]}
        </span>
      )}
    </span>
  );
}

/** Horizontal bar, 0-100, for interest scores. */
export function ScoreBar({ value, strong }: { value: number; strong?: boolean }) {
  return (
    <div aria-hidden className="h-2 overflow-hidden rounded-full bg-mist">
      <div
        className={cn("h-full rounded-full", strong ? "bg-teal" : "bg-line")}
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** Low / middle / high as three filled steps, with the level in words for screen readers. */
export function LevelDots({ level, label }: { level: "low" | "mid" | "high"; label: string }) {
  const filled = level === "low" ? 1 : level === "mid" ? 2 : 3;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="inline-flex gap-1">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-2 w-5 rounded-full", i <= filled ? "bg-navy" : "bg-line")}
          />
        ))}
      </span>
      <span className="text-sm font-semibold text-navy">{label}</span>
    </span>
  );
}
