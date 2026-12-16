import { cn } from "@/lib/cn";

/** Segmented progress: one segment per questionnaire part, filled proportionally. */
export function ProgressBar({
  parts,
  label,
  className,
}: {
  parts: { done: number; total: number }[];
  label: string;
  className?: string;
}) {
  const done = parts.reduce((a, p) => a + p.done, 0);
  const total = parts.reduce((a, p) => a + p.total, 0);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className={cn("flex gap-1", className)}
    >
      {parts.map((p, i) => (
        <div
          key={i}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
          style={{ flexGrow: p.total }}
        >
          <div
            className="h-full rounded-full bg-teal transition-[width] duration-300"
            style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }}
          />
        </div>
      ))}
    </div>
  );
}
