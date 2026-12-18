"use client";

import { ArrowLeft, ArrowRight, Check, Circle, MapPin, Route } from "lucide-react";
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { EmptyState } from "@/components/portal/empty-state";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { RequestState } from "@/components/portal/request-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useApiResource } from "@/hooks/use-api-resource";
import { useLinkedSection } from "@/hooks/use-linked-section";
import { getTreatmentStages, stageAnchor, type Stage } from "@/lib/education/treatment-roadmap";
import type { TreatmentDetail } from "@/lib/patient-api-types";
import { formatDate } from "@/lib/portal-format";
import { cn } from "@/lib/utils";
import { StageAppointments, StageDetails, stageDate, stageLabels } from "./stage-details";

const treatmentLabels = { active: "Active", completed: "Completed", planned: "Planned" };
const stageIcons = { completed: Check, current: MapPin, upcoming: Circle };

function subscribeToHash(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}
const getHash = () => window.location.hash.slice(1);
const getServerHash = () => "";

function RoadmapNodes({ planId, stages, selected, select }: {
  planId: string;
  stages: Stage[];
  selected: Stage;
  select: (stage: Stage) => void;
}) {
  const [dismissedPreview, setDismissedPreview] = useState<string | null>(null);

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Choose a treatment stage</legend>
      <ol
        className="grid gap-y-1 lg:grid-cols-[repeat(var(--stage-count),minmax(0,1fr))] lg:gap-y-0"
        style={{ "--stage-count": stages.length } as CSSProperties}
      >
        {stages.map((stage, index) => {
          const Icon = stageIcons[stage.status];
          const isSelected = selected.id === stage.id;
          const anchor = stageAnchor(planId, stage.id);

          return (
            <li id={anchor} key={stage.id} className="group relative min-w-0 scroll-mt-24" onPointerEnter={() => setDismissedPreview(null)} onKeyDown={event => { if (event.key === "Escape") setDismissedPreview(stage.id); }}>
              {stage.milestones.map(item => <span key={item.id} id={item.id} className="pointer-events-none absolute top-0 scroll-mt-24" />)}
              {index < stages.length - 1 && (
                <span aria-hidden="true" className={cn(
                  "absolute top-5 left-[1.625rem] h-[calc(100%+0.25rem)] w-0.5 lg:left-1/2 lg:h-0.5 lg:w-full",
                  stage.status === "completed" ? "bg-primary-accent" : "bg-border",
                )} />
              )}
              <input
                className="peer sr-only"
                type="radio"
                name={`roadmap-${planId}`}
                id={`${anchor}-choice`}
                checked={isSelected}
                onChange={() => select(stage)}
                onFocus={() => setDismissedPreview(null)}
                aria-label={`${stage.title}, ${stageLabels[stage.status]}`}
                aria-describedby={`${anchor}-description`}
              />
              <label
                htmlFor={`${anchor}-choice`}
                className={cn(
                  "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring lg:flex-col lg:items-center lg:gap-2 lg:px-1 lg:text-center motion-safe:transition-colors",
                )}
              >
                <span aria-hidden="true" className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full border motion-safe:transition-colors",
                  stage.status === "completed" && "border-primary-accent bg-primary-soft text-primary-text",
                  stage.status === "current" && "border-primary bg-primary text-primary-foreground ring-4 ring-primary-soft",
                  stage.status === "upcoming" && "bg-background text-muted-foreground",
                  isSelected && stage.status !== "current" && "outline-2 outline-offset-2 outline-secondary-accent",
                )}><Icon className="size-4" /></span>
                <span className={cn("min-w-0 rounded-md px-1 py-0.5 motion-safe:transition-colors", isSelected ? "bg-secondary-soft" : "group-hover:bg-muted")}>
                  <span className="block text-sm leading-tight font-semibold">{stage.title}</span>
                  <span className={cn(
                    "mt-0.5 block text-xs font-medium",
                    stage.status === "upcoming" ? "text-muted-foreground" : "text-primary-text",
                  )}>{stageLabels[stage.status]}</span>
                </span>
              </label>
              <span id={`${anchor}-description`} className="sr-only">{stage.purpose} {stageDate(stage)}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-full z-10 hidden w-52 rounded-lg border bg-card p-3 text-left text-xs leading-relaxed shadow-md",
                  dismissedPreview !== stage.id && "lg:group-hover:block lg:group-focus-within:block",
                  index === 0 ? "left-0" : index === stages.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                <strong className="block text-primary-text">{stageLabels[stage.status]}</strong>
                <span className="mt-1 block">{stage.purpose}</span>
                <span className="mt-1 block text-muted-foreground">{stageDate(stage)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </fieldset>
  );
}

function TreatmentPlan({ plan }: { plan: TreatmentDetail }) {
  const stages = getTreatmentStages(plan);
  const hash = useSyncExternalStore(subscribeToHash, getHash, getServerHash);
  const [choice, setChoice] = useState<{ id: string; hash: string } | null>(null);
  const linked = stages.find(stage => stageAnchor(plan.id, stage.id) === hash || stage.milestones.some(item => item.id === hash));
  const current = stages.find(stage => stage.status === "current");
  const selected = (choice?.hash === hash ? stages.find(stage => stage.id === choice.id) : undefined)
    ?? linked ?? current ?? stages.find(stage => stage.status === "upcoming") ?? stages.at(-1);
  const index = selected ? stages.indexOf(selected) : -1;
  const previous = stages[index - 1];
  const next = stages[index + 1];
  const linkedVisits = new Set(stages.flatMap(stage => stage.appointments.map(item => item.id)));
  const otherAppointments = plan.appointments.filter(item => !linkedVisits.has(item.id));
  const select = (stage: Stage) => setChoice({ id: stage.id, hash });

  return (
    <article id={plan.id} className="scroll-mt-24 space-y-5" aria-label={plan.title}>
      <header className="grid gap-3 rounded-xl border bg-card px-4 py-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:px-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{plan.title}</h2>
            <Badge variant="progress">{treatmentLabels[plan.status]}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
            {plan.started_on && <span>Started {formatDate(plan.started_on)}</span>}
            {plan.estimated_completion_on && <span>Estimated completion {formatDate(plan.estimated_completion_on)}</span>}
            {plan.completed_on && <span>Confirmed completion {formatDate(plan.completed_on)}</span>}
          </p>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">{plan.completed_milestone_count} of {plan.total_milestone_count} milestones complete</p>
          {plan.total_milestone_count > 0 && <div className="origin-left motion-safe:animate-[roadmap-progress_280ms_ease-out]"><Progress value={plan.completed_milestone_count} max={plan.total_milestone_count} aria-label="Treatment milestones completed" className="h-1.5" /></div>}
          <p className="mt-1 text-xs text-muted-foreground">Counts completed steps in the plan.</p>
        </div>
      </header>

      <Card className="p-4 sm:p-5">
        <h3 className="text-lg font-semibold">Treatment roadmap</h3>
        {selected ? (
          <>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">Choose any stage to see its purpose and related appointments.</p>
            <RoadmapNodes planId={plan.id} stages={stages} selected={selected} select={select} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <Button variant="ghost" disabled={!previous} onClick={() => previous && select(previous)}><ArrowLeft aria-hidden="true" className="size-4" /> Previous stage</Button>
              <p className="text-xs text-muted-foreground" aria-live="polite">{selected.title} · Stage {index + 1} of {stages.length}</p>
              <Button variant="ghost" disabled={!next} onClick={() => next && select(next)}>Next stage <ArrowRight aria-hidden="true" className="size-4" /></Button>
            </div>
            <div className="pt-4">
              <StageDetails key={selected.id} plan={plan} stage={selected} next={next} />
            </div>
          </>
        ) : <p className="mt-1 text-sm text-muted-foreground">No milestones have been added to this plan.</p>}
      </Card>

      {(plan.patient_instructions.length > 0 || (!selected?.why && plan.objectives.length > 0)) && (
        <details className="group rounded-xl border bg-card px-4 sm:px-5">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Plan-wide goals and care instructions</summary>
          <div className="grid gap-4 pb-4 text-sm leading-relaxed sm:grid-cols-2 motion-safe:group-open:animate-[roadmap-reveal_180ms_ease-out]">
            {plan.objectives.length > 0 && <div><h3 className="font-semibold">What we’re working toward</h3><ul className="mt-1 list-disc space-y-1 pl-5">{plan.objectives.map(item => <li key={item}>{item}</li>)}</ul></div>}
            {plan.patient_instructions.length > 0 && <div><h3 className="font-semibold">What you can do right now</h3><ul className="mt-1 list-disc space-y-1 pl-5">{plan.patient_instructions.map(item => <li key={item}>{item}</li>)}</ul></div>}
          </div>
        </details>
      )}
      {otherAppointments.length > 0 && <PortalSection title="Other appointments in this plan"><StageAppointments appointments={otherAppointments} /></PortalSection>}
    </article>
  );
}

export function TreatmentJourney() {
  const { state, retry } = useApiResource("/api/patient/treatments");
  useLinkedSection(state.status === "success");

  return (
    <>
      <PageHeader title="My Journey" description="See where you started, what you’re working on now, and what happens next." />
      {state.status === "success" ? (
        state.data.length > 0
          ? <div className="space-y-8">{state.data.map(plan => <TreatmentPlan key={plan.id} plan={plan} />)}</div>
          : <Card><EmptyState icon={Route} title="No treatment plans yet" description="Plans shared by your care team will appear here." /></Card>
      ) : <RequestState failed={state.status === "error"} label="treatment plans" retry={retry} />}
    </>
  );
}
