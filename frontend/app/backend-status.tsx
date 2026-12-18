"use client";

import { useApiResource } from "@/hooks/use-api-resource";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const statusLabels = {
  checking: "Checking connection…",
  connected: "Connected",
  unavailable: "Unavailable",
};

export function BackendStatus() {
  const { state, retry } = useApiResource("/health");
  const status = state.status === "loading" ? "checking"
    : state.status === "success" && state.data.status === "ok" ? "connected" : "unavailable";

  return (
    <Card className="px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Backend status</h2>
          <p role="status" className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${status === "connected" ? "bg-primary" : status === "unavailable" ? "bg-danger" : "bg-muted-foreground"}`}
            />
            {statusLabels[status]}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={retry}
          disabled={status === "checking"}
        >
          Check again
        </Button>
      </div>
    </Card>
  );
}
