import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ href = "/patient/dashboard", className }: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("inline-flex min-h-11 items-center rounded text-[29px] leading-none font-semibold tracking-[-0.075em] text-logo", className)}>
      dvija
    </Link>
  );
}
