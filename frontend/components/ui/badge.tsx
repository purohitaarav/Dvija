import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  neutral: "bg-muted text-foreground",
  progress: "bg-primary-soft text-primary-text",
  info: "bg-secondary-soft text-secondary",
};

export function Badge({ className, variant = "neutral", ...props }: ComponentProps<"span"> & {
  variant?: keyof typeof variants;
}) {
  return <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", variants[variant], className)} {...props} />;
}
