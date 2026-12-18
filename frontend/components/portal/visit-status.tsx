import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/lib/patient-api-types";

const labels: Record<AppointmentStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function VisitStatus({ status }: { status: AppointmentStatus }) {
  return <Badge variant={status === "completed" ? "progress" : status === "scheduled" ? "info" : "neutral"}>{labels[status]}</Badge>;
}
