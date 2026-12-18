"use client";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { appointmentEducation } from "@/lib/education/appointment-education";
import type { AppointmentDetail } from "@/lib/patient-api-types";
import { InlineAsk } from "./inline-ask";
import { GlossaryText, ProviderNotes } from "./provider-notes";
import { RecordReferences } from "./record-references";

export function AppointmentExplanation({ visit }: { visit: AppointmentDetail }) {
  const { sections, references, suggestions } = appointmentEducation(visit);
  const scheduled = visit.status === "scheduled";

  return (
    <Card role="region" aria-labelledby="appointment-education-title" className="overflow-hidden">
      <header className="border-b bg-primary-soft px-5 py-4 sm:px-6">
        <Badge variant="info">Simulated AI education</Badge>
        <h2 id="appointment-education-title" className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
          {scheduled ? "Prepare for your appointment" : "Understand your appointment"}
        </h2>
        {visit.provider_notes && (
          <details className="mt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-secondary">Read original provider note</summary>
            <div className="mb-2 rounded-lg border bg-card p-4"><ProviderNotes notes={visit.provider_notes} /></div>
          </details>
        )}
      </header>
      <div className="divide-y divide-border px-5 sm:px-6">
        {sections.map(section => (
          <section key={section.heading} id={section.heading === "What to bring and prepare" ? "visit-preparation" : undefined} className="scroll-mt-24 py-4">
            <p className="text-xs font-medium text-muted-foreground">{section.kind === "record" ? "From your records" : "General education"}</p>
            <h3 className="mt-1 text-base font-semibold">{section.kind === "general" ? "Why it matters" : section.heading}</h3>
            <GlossaryText text={section.text} />
            {Boolean(section.items?.length) && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {section.items?.map(item => <li key={item}>{item}</li>)}
              </ul>
            )}
            {section.kind === "general" && <InlineAsk visit={visit} question={suggestions[0]} />}
          </section>
        ))}
        <div className="pb-4"><RecordReferences items={references} /></div>
      </div>
    </Card>
  );
}
