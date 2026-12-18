import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Progress({ className, max = 100, ...props }: ComponentProps<"progress">) {
  return <progress max={max} className={cn("portal-progress block h-2.5 w-full", className)} {...props} />;
}
