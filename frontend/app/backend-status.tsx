"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8002";

const statusLabels = {
  checking: "Checking connection…",
  connected: "Connected",
  unavailable: "Unavailable",
};

export function BackendStatus() {
  const [status, setStatus] = useState<keyof typeof statusLabels>("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function checkBackend() {
      try {
        const response = await fetch(new URL("/health", apiUrl), {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
        });

        if (!response.ok) {
          throw new Error("The health endpoint returned an error");
        }

        const health = await response.json();
        if (!controller.signal.aborted) {
          setStatus(health?.status === "ok" ? "connected" : "unavailable");
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("unavailable");
        }
      }
    }

    void checkBackend();
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setStatus("checking");
    setAttempt((previous) => previous + 1);
  }

  return (
    <Card className="px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Backend status</h2>
          <p role="status" className="mt-1 flex items-center gap-2 text-sm text-muted">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${status === "connected" ? "bg-emerald-700" : status === "unavailable" ? "bg-red-700" : "bg-stone-400"}`}
            />
            {statusLabels[status]}
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          disabled={status === "checking"}
          className="rounded-md border border-line px-3 py-2 text-sm font-semibold hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
        >
          Check again
        </button>
      </div>
    </Card>
  );
}
