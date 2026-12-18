import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { InlineAsk } from "@/components/education/inline-ask";
import { ScheduleButton } from "@/components/scheduling/appointment-scheduling";
import { VisitStatus } from "@/components/portal/visit-status";
import { Badge } from "@/components/ui/badge";
import type { TreatmentDetail, TreatmentMilestone } from "@/lib/patient-api-types";
import type { Stage } from "@/lib/education/treatment-roadmap";
import { appointmentHref, formatDate, visitDateTime } from "@/lib/portal-format";

export const stageLabels = { completed: "Completed", current: "You are here", upcoming: "Upcoming" };
const milestoneLabels = { completed: "Completed", active: "Current", upcoming: "Upcoming" };
const contentMotion = "motion-safe:group-open:animate-[roadmap-reveal_180ms_ease-out]";

export function milestoneDate(milestone: TreatmentMilestone) {
  if (milestone.completed_on) return `Completed ${formatDate(milestone.completed_on)}`;
  if (milestone.started_on && milestone.estimated_on) {
    return `Started ${formatDate(milestone.started_on)} · Estimated target ${formatDate(milestone.estimated_on)}`;
  }
  if (milestone.started_on) return `Started ${formatDate(milestone.started_on)}`;
  return milestone.estimated_on ? `Estimated target ${formatDate(milestone.estimated_on)}` : null;
}

export function stageDate(stage: Stage) {
  const latest = stage.milestones.at(-1);
  return latest ? milestoneDate(latest) : null;
}

export function StageAppointments({ appointments }: { appointments: TreatmentDetail["appointments"] }) {
  if (!appointments.length) return <p className="text-sm text-muted-foreground">No appointments are linked to this stage yet.</p>;

  return (
    <div className="divide-y divide-border">
      {appointments.map(visit => (
        <details className="group" key={visit.id}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 rounded-lg px-1 py-2 text-sm hover:bg-background [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{visit.title}</p>
              <time dateTime={visit.starts_at} className="mt-1 block text-xs text-muted-foreground">
                {visitDateTime(visit.starts_at, visit.time_zone)}
              </time>
            </div>
            <VisitStatus status={visit.status} />
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-open:rotate-180 motion-safe:transition-transform" />
          </summary>
          <div className={`px-1 pb-3 text-sm leading-relaxed ${contentMotion}`}>
            <p>{visit.summary}</p>
            <Link href={appointmentHref(visit.id)} className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-secondary hover:underline">
              {visit.status === "scheduled" ? "Prepare for this appointment" : "Read appointment explanation"}
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            {visit.can_reschedule && <div className="mt-2"><ScheduleButton id={visit.id} /></div>}
          </div>
        </details>
      ))}
    </div>
  );
}

function StageMilestones({ stage }: { stage: Stage }) {
  const hasInstructions = stage.milestones.some(item => item.patient_instructions.length > 0);

  return (
    <>
      <details className="group rounded-lg border bg-card px-4">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Milestones in this stage ({stage.milestones.length})</summary>
        <ul className={`divide-y divide-border pb-2 ${contentMotion}`}>
          {stage.milestones.map(milestone => (
            <li key={milestone.id} className="py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{milestone.title}</p>
                <Badge variant={milestone.status === "upcoming" ? "neutral" : "progress"}>{milestoneLabels[milestone.status]}</Badge>
              </div>
              <p className="mt-1 text-muted-foreground">{milestone.description}</p>
              {milestoneDate(milestone) && <p className="mt-1 text-xs text-muted-foreground">{milestoneDate(milestone)}</p>}
            </li>
          ))}
        </ul>
      </details>
      {hasInstructions && (
        <details className="group rounded-lg border bg-card px-4" open={stage.status === "current" ? true : undefined}>
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">What you can do right now</summary>
          <ul className={`list-disc space-y-2 pb-4 pl-5 text-sm leading-relaxed ${contentMotion}`}>
            {[...new Set(stage.milestones.flatMap(item => item.patient_instructions))].map(instruction => <li key={instruction}>{instruction}</li>)}
          </ul>
        </details>
      )}
    </>
  );
}

export function StageDetails({ plan, stage, next }: { plan: TreatmentDetail; stage: Stage; next?: Stage }) {
  const date = stageDate(stage);
  const headingId = `${plan.id}-selected-stage-title`;

  return (
    <section id={`${plan.id}-selected-stage`} aria-labelledby={headingId} className="scroll-mt-24 motion-safe:animate-[roadmap-reveal_180ms_ease-out]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-muted-foreground">Selected stage</p>
          <h3 id={headingId} className="mt-1 text-2xl font-semibold tracking-tight">{stage.title}</h3>
          {date && <p className="mt-1 text-sm text-muted-foreground">{date}</p>}
        </div>
        <Badge variant={stage.status === "upcoming" ? "neutral" : "progress"}>{stageLabels[stage.status]}</Badge>
      </div>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid gap-3">
          <p className="text-sm leading-relaxed">{stage.purpose}</p>
          {stage.why && (
            <details className="group rounded-lg border bg-card px-4">
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Why this stage matters</summary>
              <div className={`space-y-2 pb-4 text-sm leading-relaxed ${contentMotion}`}>
                <p className="text-xs font-semibold text-primary-text">General education</p>
                <p>{stage.why}</p>
                {plan.objectives.length > 0 && (
                  <>
                    <p className="text-xs font-semibold text-primary-text">What we’re working toward</p>
                    <ul className="list-disc space-y-1 pl-5">{plan.objectives.map(objective => <li key={objective}>{objective}</li>)}</ul>
                  </>
                )}
              </div>
            </details>
          )}
          <StageMilestones stage={stage} />
          {next && (
            <div className="border-l-2 border-primary-accent pl-3 text-sm leading-relaxed">
              <h4 className="font-semibold">Next in your roadmap: {next.title}</h4>
              <p className="text-muted-foreground">{next.purpose}</p>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-5">
          <section aria-label="Appointments in this stage" className="border-b pb-3">
            <h4 className="mb-2 font-semibold">Appointments in this stage</h4>
            <StageAppointments appointments={stage.appointments} />
          </section>
          <section aria-label="Explore this stage with Ask Dvija">
            <h4 className="font-semibold">Explore this stage</h4>
            <p className="mt-1 text-sm text-muted-foreground">Ask Dvija uses this stage and its linked records.</p>
            <InlineAsk stage={{ kind: "stage", planId: plan.id, stageId: stage.id }} question="Ask Dvija about this stage" suggestions={stage.questions} />
          </section>
        </div>
      </div>
    </section>
  );
}
