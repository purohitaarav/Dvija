import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function PortalSelect({ label, className, ...props }: ComponentProps<"select"> & { label: string }) {
  return (
    <label className={cn("grid min-w-0 gap-1.5 text-sm font-medium", className)}>
      {label}
      <select className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground" {...props} />
    </label>
  );
}
