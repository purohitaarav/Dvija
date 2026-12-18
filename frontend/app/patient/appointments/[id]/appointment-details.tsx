"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ScheduleButton } from "@/components/scheduling/appointment-scheduling";
import { AppointmentExplanation } from "@/components/education/appointment-explanation";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { RequestState } from "@/components/portal/request-state";
import { VisitStatus } from "@/components/portal/visit-status";
import { Badge } from "@/components/ui/badge";
import { useLinkedSection } from "@/hooks/use-linked-section";
import { useApiResource } from "@/hooks/use-api-resource";
import type { AppointmentDetail } from "@/lib/patient-api-types";
import { careLabels, visitDateTime } from "@/lib/portal-format";

const relatedLink = "inline-flex min-h-11 w-fit items-center gap-2 rounded text-sm font-medium text-secondary underline underline-offset-4";

export function AppointmentDetails({ id }: { id: string }) {
  const { state, retry } = useApiResource(`/api/patient/appointments/${encodeURIComponent(id)}`);

  useLinkedSection(state.status === "success");

  return (
    <>
      <Link href="/patient/appointments" className={`${relatedLink} mb-3`}>
        <ArrowLeft aria-hidden="true" className="size-4" /> All appointments
      </Link>
      {state.status === "success" ? <VisitDetails data={state.data} /> : state.status === "error" && state.httpStatus === 404 ? (
        <PageHeader title="Appointment not found" description="Choose a visit from your appointment list." />
      ) : <RequestState failed={state.status === "error"} label="this appointment" retry={retry} />}
    </>
  );
}

function VisitDetails({ data }: { data: AppointmentDetail }) {
  const visitDate = visitDateTime(data.starts_at, data.practice.time_zone);
  return (
    <>
      <PageHeader title={data.title} description={visitDate} aside={<div className="flex flex-wrap gap-2"><Badge>Sample visit</Badge><VisitStatus status={data.status} />{data.can_reschedule && <ScheduleButton id={data.id} />}</div>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <AppointmentExplanation visit={data} />
        </div>
        <div className="grid min-w-0 gap-5">
          <PortalSection title="Appointment overview">
            <dl className="grid gap-3 text-sm">
              {[
                ["Type", careLabels[data.care_type]], ["Provider", data.provider.name], ["Practice", data.practice.name],
                ["Duration", `${data.duration_minutes} minutes`],
              ].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="mt-0.5 font-medium">{value}</dd></div>)}
              {data.treatment && (
                <div><dt className="text-muted-foreground">Treatment plan</dt><dd><Link href={`/patient/journey#${data.treatment.id}`} className={relatedLink}>{data.treatment.title}</Link></dd></div>
              )}
              {data.milestones.length > 0 && (
                <div>
                  <dt className="text-muted-foreground">Related milestones</dt>
                  <dd><ul>{data.milestones.map(item => <li key={item.id}><Link href={`/patient/journey#${item.id}`} className={relatedLink}>{item.title}</Link></li>)}</ul></dd>
                </div>
              )}
            </dl>
          </PortalSection>
          {(data.photo_sessions.length > 0 || data.documents.length > 0) && (
            <PortalSection title="Related records">
              <ul>
                {data.photo_sessions.map(session => <li key={session.id}><Link href={`/patient/gallery#${session.id}`} className={relatedLink}>{session.title}</Link></li>)}
                {data.documents.map(document => <li key={document.id}><Link href={`/patient/documents#${document.id}`} className={relatedLink}>{document.title}</Link></li>)}
              </ul>
            </PortalSection>
          )}
        </div>
      </div>
    </>
  );
}
