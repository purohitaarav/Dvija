import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { BackendStatus } from "./backend-status";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <section aria-labelledby="dvija-title" className="w-full max-w-md">
        <Logo className="mb-8" />
        <h1 id="dvija-title" className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          Your dental care, all in one place
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Follow your treatment progress and see what’s next in your dental care.
        </p>
        <Link href="/patient/dashboard" className={buttonClass({ className: "mt-6 mb-9" })}>
          Open patient portal <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
        <BackendStatus />
      </section>
    </main>
  );
}
