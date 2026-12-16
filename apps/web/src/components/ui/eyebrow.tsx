import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Uppercase section label with the smu.tn vertical rule. */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("eyebrow text-teal", className)} {...props} />;
}
