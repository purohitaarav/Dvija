"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText } from "lucide-react";
import type { RecordReference } from "@/lib/education/records";

export function RecordReferences({ items, onNavigate }: { items: RecordReference[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  if (items.length === 0) return null;

  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-muted-foreground">Patient record references</p>
      <ul className="mt-1 space-y-1">
        {items.map(({ href, label }) => {
          const samePage = href.startsWith(`${pathname}#`);
          const ReferenceLink = samePage ? "a" : Link;
          return (
            <li key={href}>
              <ReferenceLink href={samePage ? href.slice(pathname.length) : href} onClick={onNavigate} className="inline-flex min-h-11 items-center gap-2 rounded text-sm text-secondary underline-offset-4 hover:underline focus-visible:underline">
                <FileText aria-hidden="true" className="size-4 shrink-0" />
                {label}
              </ReferenceLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
