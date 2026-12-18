import type { CareType } from "./patient-api-types";

export const careLabels: Record<CareType, string> = {
  general_dentistry: "General dentistry",
  orthodontics: "Orthodontics",
};

export function formatDate(value: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(value));
}

export function visitDateTime(value: string, timeZone: string) {
  return formatDate(value, { dateStyle: "long", timeStyle: "short", timeZone });
}

export function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

export function appointmentHref(id: string) {
  return `/patient/appointments/${encodeURIComponent(id)}`;
}
