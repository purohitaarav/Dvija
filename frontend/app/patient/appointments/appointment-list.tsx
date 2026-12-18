"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ScheduleButton } from "@/components/scheduling/appointment-scheduling";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { PortalSelect } from "@/components/portal/portal-select";
import { RequestState } from "@/components/portal/request-state";
import { VisitStatus } from "@/components/portal/visit-status";
import { Input } from "@/components/ui/input";
import { useApiResource } from "@/hooks/use-api-resource";
import type { Appointment, PatientProfile } from "@/lib/patient-api-types";
import { appointmentHref, careLabels, visitDateTime } from "@/lib/portal-format";

function VisitList({ items, profile, empty }: {
  items: Appointment[];
  profile: PatientProfile;
  empty: string;
}) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;

  return (
    <ul className="divide-y divide-border">
      {items.map((visit) => {
        const provider = profile.providers.find(({ id }) => id === visit.provider_id);
        return (
          <li key={visit.id}>
            <Link href={appointmentHref(visit.id)} className="flex items-center justify-between gap-3 rounded-md px-2 py-4 hover:bg-background">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{visit.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  <time dateTime={visit.starts_at}>{visitDateTime(visit.starts_at, profile.practice.time_zone)}</time>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{careLabels[visit.care_type]}{provider && ` · ${provider.name}`}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <VisitStatus status={visit.status} />
                <ArrowRight aria-hidden="true" className="hidden size-4 text-secondary sm:block" />
              </div>
            </Link>
            {visit.can_reschedule && <div className="px-2 pb-3"><ScheduleButton id={visit.id} /></div>}
          </li>
        );
      })}
    </ul>
  );
}

export function AppointmentList() {
  const visits = useApiResource("/api/patient/appointments");
  const profile = useApiResource("/api/patient/profile");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");

  return (
    <>
      <PageHeader title="Appointments" description="Review upcoming visits and your appointment history." />
      {visits.state.status === "success" && profile.state.status === "success" ? (
        <div className="grid gap-5">
          <PortalSection title="Upcoming appointments">
            <VisitList items={visits.state.data.upcoming} profile={profile.state.data} empty="No upcoming appointments." />
          </PortalSection>
          <PortalSection title="Appointment history">
            <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
              <label className="grid gap-1.5 text-sm font-medium">
                Search history
                <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Visit or provider" />
              </label>
              <PortalSelect label="Appointment type" value={kind} onChange={(event) => setKind(event.target.value)}>
                <option value="all">All types</option>
                {Object.entries(careLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </PortalSelect>
            </div>
            <VisitList
              profile={profile.state.data}
              items={visits.state.data.history.filter((item) => {
                const provider = profile.state.status === "success"
                  ? profile.state.data.providers.find(({ id }) => id === item.provider_id)
                  : undefined;
                return (kind === "all" || kind === item.care_type)
                  && `${item.title} ${provider?.name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());
              })}
              empty="No past appointments match these filters."
            />
          </PortalSection>
        </div>
      ) : (
        <RequestState failed={visits.state.status === "error" || profile.state.status === "error"} label="appointments" retry={() => { visits.retry(); profile.retry(); }} />
      )}
    </>
  );
}
