"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Camera, FileText, Route, Wallet } from "lucide-react";
import { ScheduleButton } from "@/components/scheduling/appointment-scheduling";
import { InlineAsk } from "@/components/education/inline-ask";
import { PageHeader } from "@/components/portal/page-header";
import { PortalLoading } from "@/components/portal/portal-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useApiResource } from "@/hooks/use-api-resource";
import { appointmentHref, formatDate, formatMoney } from "@/lib/portal-format";
import type { Activity, ActivityType, PatientDashboard, TreatmentSummary } from "@/lib/patient-api-types";

const activityIcons = {
  treatment: Route,
  appointment: CalendarCheck,
  gallery: Camera,
  finances: Wallet,
  document: FileText,
} satisfies Record<ActivityType, typeof Route>;

const cardTitle = "flex items-center gap-2 text-sm font-semibold";
const detailLink = "inline-flex min-h-11 w-fit items-center gap-2 rounded-md text-sm font-medium text-secondary underline-offset-4 hover:underline";

function TreatmentCard({ treatment }: { treatment: TreatmentSummary | null }) {
  const aligners = treatment?.aligner_progress;
  const progressLabel = aligners
    ? `Aligner set ${aligners.current_set} of ${aligners.total_sets}`
    : treatment && `${treatment.completed_milestone_count} of ${treatment.total_milestone_count} milestones complete`;
  const started = treatment?.started_on;
  const estimatedFinish = treatment?.estimated_completion_on;

  return (
    <Card role="region" aria-labelledby="treatment-title" className="overflow-hidden">
      <div className="p-5 sm:p-6">
        <h2 id="treatment-title" className={cardTitle}>
          <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-text">
            <Route aria-hidden="true" className="size-[17px]" />
          </span>
          {aligners ? "Treatment progress" : "Treatment milestones"}
        </h2>
        {treatment ? (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-semibold tracking-tight">{treatment.title}</h3>
              <Badge variant="progress">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary-accent" />
                In progress
              </Badge>
            </div>
            <div className="mt-5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span id="treatment-progress-label" className="font-medium">{progressLabel}</span>
                {aligners && <span aria-hidden="true" className="font-semibold text-primary-text tabular-nums">{treatment.progress_percent}%</span>}
              </div>
              {aligners ? <Progress value={treatment.progress_percent} aria-labelledby="treatment-progress-label" />
                : treatment.total_milestone_count > 0 && (
                  <Progress value={treatment.completed_milestone_count} max={treatment.total_milestone_count} aria-labelledby="treatment-progress-label" />
                )}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Started</dt>
                <dd className="mt-1 font-medium">
                  {started
                    ? <time dateTime={started}>{formatDate(started, { month: "long", year: "numeric" })}</time>
                    : "Pending"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Estimated finish</dt>
                <dd className="mt-1 font-medium">
                  {estimatedFinish
                    ? <time dateTime={estimatedFinish}>{formatDate(estimatedFinish, { month: "long", year: "numeric" })}</time>
                    : "To be confirmed"}
                </dd>
              </div>
            </dl>
          </>
        ) : <p className="mt-4 text-sm text-muted-foreground">No active treatment plan.</p>}
      </div>
      <div className="border-t px-5 py-1 sm:px-6">
        <Link href={treatment ? `/patient/journey#${treatment.id}` : "/patient/journey"} className={detailLink}>
          View my journey <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </Card>
  );
}

function CareUpdate({ data }: { data: PatientDashboard }) {
  const recent = data.previous_appointment;
  const upcoming = data.upcoming_appointment;
  const stage = data.active_treatment?.active_milestone;
  const question = stage?.title.toLowerCase().includes("elastics")
    ? "Why am I wearing elastics?"
    : "How is my treatment progressing?";

  return (
    <Card role="region" aria-labelledby="care-update-title" className="mb-5 border-primary-accent/40 bg-primary-soft p-5 sm:p-6">
      <h2 id="care-update-title" className="text-xl font-semibold tracking-tight">Your care update</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-primary-text">Last appointment{recent ? ` · ${formatDate(recent.starts_at, { month: "long", day: "numeric", timeZone: recent.time_zone })}` : ""}</p>
          <p className="mt-1 text-sm leading-relaxed">{recent?.summary ?? "No completed appointments yet."}</p>
          {recent && <Link href={appointmentHref(recent.id)} className={detailLink}>Understand my last visit <ArrowRight aria-hidden="true" className="size-4" /></Link>}
        </div>
        <div className="border-t pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <p className="text-xs font-semibold text-primary-text">Next appointment</p>
          {upcoming ? (
            <>
              <p className="mt-1 text-sm font-medium">{formatDate(upcoming.starts_at, { dateStyle: "long", timeStyle: "short", timeZone: upcoming.time_zone })}</p>
              <p className="mt-1 text-sm">{upcoming.title}</p>
              <Link href={`${appointmentHref(upcoming.id)}#visit-preparation`} className={detailLink}>Prepare for my next visit <ArrowRight aria-hidden="true" className="size-4" /></Link>
              {upcoming.can_reschedule && <div className="mt-1"><ScheduleButton id={upcoming.id} /></div>}
            </>
          ) : <p className="mt-1 text-sm">No appointment scheduled.</p>}
        </div>
      </div>
      {stage && <p className="mt-3 border-t pt-3 text-sm">Current stage <strong>{stage.title}</strong></p>}
      <InlineAsk question={question} />
    </Card>
  );
}

function activityHref(item: Activity) {
  if (item.document_id) return `/patient/documents#${item.document_id}`;
  if (item.photo_session_id) return `/patient/gallery#${item.photo_session_id}`;
  if (item.appointment_id) return appointmentHref(item.appointment_id);
  if (item.kind === "finances") return "/patient/finances";
  if (item.treatment_plan_id) return `/patient/journey#${item.treatment_plan_id}`;
}

function RecentActivity({ items, timeZone }: { items: Activity[]; timeZone: string }) {
  return (
    <Card role="region" aria-labelledby="activity-title" className="p-5 sm:p-6 ">
      <h2 id="activity-title" className="text-base font-semibold tracking-tight">Recent activity</h2>
      {items.length > 0 ? (
        <ul className="mt-2 divide-y divide-border">
          {items.map((item) => {
            const Icon = activityIcons[item.kind];
            const href = activityHref(item);
            return (
              <li key={item.id} className="flex items-center gap-3 py-3.5 last:pb-0">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1 text-sm font-medium">
                  {href ? <Link className="inline-flex min-h-11 items-center text-secondary underline-offset-4 hover:underline" href={href}>{item.title}</Link> : item.title}
                </div>
                <time dateTime={item.occurred_at} className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(item.occurred_at, { month: "short", day: "numeric", timeZone })}
                </time>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-4 text-sm text-muted-foreground">No recent activity.</p>}
    </Card>
  );
}

export function DashboardPreview() {
  const { state, retry } = useApiResource("/api/patient/dashboard");

  if (state.status === "loading") {
    return <PortalLoading label="Loading patient dashboard…" />;
  }

  if (state.status === "error") {
    return (
      <>
        <PageHeader title="Overview" description="Track your treatment progress and appointments." />
        <Card className="p-5 sm:p-6">
          <p role="alert" className="text-sm font-medium">We couldn’t load your dashboard.</p>
          <Button variant="outline" className="mt-4" onClick={retry}>Try again</Button>
        </Card>
      </>
    );
  }

  const { data } = state;

  return (
    <>
      <PageHeader
        title={`Welcome back, ${data.patient.first_name}`}
        description="Here’s where things stand with your dental care."
        aside={<Badge className="mt-1">Sample data</Badge>}
      />
      <CareUpdate data={data} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
        <TreatmentCard treatment={data.active_treatment} />
        <RecentActivity items={data.recent_activity} timeZone={data.time_zone} />
        <Card role="region" aria-labelledby="balance-title" className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6 lg:col-span-2">
          <div>
            <h2 id="balance-title" className={cardTitle}>Estimated patient balance</h2>
            <p className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(data.estimated_patient_balance_cents, data.currency)}</p>
          </div>
          <Link href="/patient/finances" className={detailLink}>View finances <ArrowRight aria-hidden="true" className="size-4" /></Link>
        </Card>
      </div>
    </>
  );
}
