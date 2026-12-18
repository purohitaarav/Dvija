import type { Appointment, AppointmentSummary, Document, TreatmentMilestone, TreatmentSummary } from "@/lib/patient-api-types";
import { appointmentHref, formatDate } from "@/lib/portal-format";

export interface RecordReference {
  href: string;
  label: string;
}

export function visitReference(visit: Appointment | AppointmentSummary, timeZone: string): RecordReference {
  return {
    href: appointmentHref(visit.id),
    label: `${formatDate(visit.starts_at, { month: "long", day: "numeric", timeZone })} · ${visit.title}`,
  };
}

export function treatmentReference(plan: TreatmentSummary): RecordReference {
  return { href: `/patient/journey#${plan.id}`, label: plan.title };
}

export function milestoneReference(milestone: TreatmentMilestone): RecordReference {
  return { href: `/patient/journey#${milestone.id}`, label: milestone.title };
}

export function documentReference(document: Document): RecordReference {
  return { href: `/patient/documents#${document.id}`, label: document.title };
}
