import { BackendStatus } from "./backend-status";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16">
      <section aria-labelledby="dwija-title" className="w-full max-w-md">
        <div aria-hidden="true" className="mb-7 h-1 w-9 rounded-full bg-emerald-700" />
        <h1 id="dwija-title" className="font-serif text-6xl tracking-tight sm:text-7xl">
          Dwija
        </h1>
        <p className="mt-4 mb-9 text-lg leading-relaxed text-muted">
          A home for your dental treatment journey.
        </p>
        <BackendStatus />
      </section>
    </main>
  );
}
