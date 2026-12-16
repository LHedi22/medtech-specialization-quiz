import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-sm border border-line bg-paper p-5 sm:p-6", className)}
      {...props}
    />
  );
}
