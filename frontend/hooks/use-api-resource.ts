"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { appointmentRevision, subscribeToAppointmentUpdates } from "@/lib/appointment-updates";
import { ApiRequestError, getApi, type ApiPath, type ApiResponse } from "@/lib/api";

const initialRevision = () => 0;

export function useApiResource<Path extends ApiPath>(path: Path) {
  type Result = { status: "success"; data: ApiResponse<Path> } | { status: "error"; httpStatus?: number };

  const revision = useSyncExternalStore(subscribeToAppointmentUpdates, appointmentRevision, initialRevision);
  const appointmentDependent = path === "/api/patient/dashboard" || path.startsWith("/api/patient/appointments")
    || path.startsWith("/api/patient/treatments") || path.startsWith("/api/patient/scheduling/");
  const resourceRevision = appointmentDependent ? revision : 0;
  const [attempt, setAttempt] = useState(0);
  const [resolved, setResolved] = useState<{ path: Path; attempt: number; result: Result }>();

  useEffect(() => {
    const controller = new AbortController();

    function settle(result: Result) {
      if (!controller.signal.aborted) {
        setResolved({ path, attempt, result });
      }
    }

    void getApi(path, controller.signal).then(
      (data) => settle({ status: "success", data }),
      (error: unknown) => settle({ status: "error", httpStatus: error instanceof ApiRequestError ? error.status : undefined }),
    );

    return () => controller.abort();
  }, [path, attempt, resourceRevision]);

  const state = resolved?.path === path && resolved.attempt === attempt
    ? resolved.result
    : { status: "loading" as const };

  return { state, retry: () => setAttempt((previous) => previous + 1) };
}
