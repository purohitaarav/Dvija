import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "bg-secondary-soft text-secondary hover:bg-muted",
  outline: "border border-input bg-card hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
};

type Variant = keyof typeof variants;

export function buttonClass({ variant = "primary", icon = false, className }: {
  variant?: Variant;
  icon?: boolean;
  className?: string;
} = {}) {
  return cn(
    "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium motion-safe:transition-colors disabled:pointer-events-none disabled:opacity-50",
    icon ? "size-11" : "px-4",
    variants[variant],
    className,
  );
}

export function Button({ className, variant, icon, type = "button", ...props }: ComponentProps<"button"> & {
  variant?: Variant;
  icon?: boolean;
}) {
  return <button type={type} className={buttonClass({ variant, icon, className })} {...props} />;
}
