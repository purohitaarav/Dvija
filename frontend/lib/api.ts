import type {
  AppointmentAvailability,
  AppointmentDetail,
  BookingConfirmation,
  AppointmentHistory,
  Document,
  FinancialSummary,
  PatientDashboard,
  PatientProfile,
  PhotoSession,
  TreatmentDetail,
} from "./patient-api-types";

interface ApiResponses {
  "/health": { status: "ok" };
  "/api/patient/profile": PatientProfile;
  "/api/patient/dashboard": PatientDashboard;
  [path: `/api/patient/scheduling/${string}`]: AppointmentAvailability;
  "/api/patient/appointments": AppointmentHistory;
  [path: `/api/patient/appointments/${string}`]: AppointmentDetail;
  "/api/patient/treatments": TreatmentDetail[];
  [path: `/api/patient/treatments/${string}`]: TreatmentDetail;
  "/api/patient/gallery": PhotoSession[];
  "/api/patient/finances": FinancialSummary;
  "/api/patient/documents": Document[];
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8002";

export type ApiPath = keyof ApiResponses;
export type ApiResponse<Path extends ApiPath> = ApiResponses[Path];

export function apiUrlFor(path: string) {
  return new URL(path, apiUrl).toString();
}

export class ApiRequestError extends Error {
  constructor(public readonly status: number, message = `API request failed (${status})`) {
    super(message);
  }
}

export async function getApi<Path extends ApiPath>(path: Path, signal: AbortSignal): Promise<ApiResponse<Path>> {
  const response = await fetch(apiUrlFor(path), {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  });

  if (!response.ok) {
    throw new ApiRequestError(response.status);
  }

  return response.json();
}


export function schedulingPath(id: string) {
  return `/api/patient/scheduling/${encodeURIComponent(id)}` as const;
}

export async function bookAppointment(id: string, startsAt: string, revision: number): Promise<BookingConfirmation> {
  const response = await fetch(apiUrlFor(schedulingPath(id)), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ starts_at: startsAt, expected_revision: revision }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiRequestError(response.status, typeof body?.detail === "string" ? body.detail : undefined);
  }
  return response.json();
}
