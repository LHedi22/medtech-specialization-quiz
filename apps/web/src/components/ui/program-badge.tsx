import type { Program } from "@quiz/engine";
import { cn } from "@/lib/cn";

export const programBg: Record<Program, string> = { SE: "bg-se", CSE: "bg-cse", RE: "bg-re" };
const programText: Record<Program, string> = {
  SE: "text-white",
  CSE: "text-navy-900",
  RE: "text-white",
};

/** Program initials on the program colour. Always shown next to the program name. */
export function ProgramBadge({ program, className }: { program: Program; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-7 min-w-10 items-center justify-center rounded-xs px-2 text-xs font-bold tracking-wider",
        programBg[program],
        programText[program],
        className,
      )}
    >
      {program}
    </span>
  );
}
