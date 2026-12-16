import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Variant = "primary" | "cta" | "ghost";

const variants: Record<Variant, string> = {
  primary: "btn btn-primary",
  cta: "btn btn-cta",
  ghost: "btn btn-ghost",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cn(variants[variant], className)} {...props} />;
}

/** A link styled as a button. Use for navigation; use <Button> for actions. */
export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cn(variants[variant], className)} {...props} />;
}
