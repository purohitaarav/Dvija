"use client";

import Image from "next/image";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { PortalSelect } from "@/components/portal/portal-select";
import { RequestState } from "@/components/portal/request-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useApiResource } from "@/hooks/use-api-resource";
import { useLinkedSection } from "@/hooks/use-linked-section";
import { apiUrlFor } from "@/lib/api";
import type { Document, DocumentType } from "@/lib/patient-api-types";
import { appointmentHref, formatDate } from "@/lib/portal-format";

const labels: Record<DocumentType, string> = {
  treatment_plan: "Treatment plan",
  visit_summary: "Visit summary",
  insurance_estimate: "Insurance estimate",
  receipt: "Receipt",
  consent: "Consent",
  care_instructions: "Care instructions",
  diagnostic_image: "Diagnostic image",
  payment_agreement: "Payment agreement",
};

const documentTakeaways: Record<string, string> = {
  "doc-elastics": "This handout explains when to contact your practice about elastics. Confirm your individual wear schedule and placement with your care team.",
  "doc-insurance": "This is an estimate of what insurance may contribute. Check Finances for payments the practice has actually recorded.",
  "doc-plan": "Review your treatment goals, planned stages, and estimated completion.",
};

const relatedLink = "inline-flex min-h-11 items-center text-sm text-secondary underline underline-offset-4";

function DocumentRow({ document }: { document: Document }) {
  const category = labels[document.kind];
  return (
    <li id={document.id} className="flex scroll-mt-24 flex-wrap justify-between gap-3 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary-soft text-secondary">
          <FileText aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{document.title}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge>{category}</Badge>
            <p className="text-sm text-muted-foreground">Uploaded <time dateTime={document.published_on}>{formatDate(document.published_on)}</time></p>
          </div>
          {documentTakeaways[document.id] && <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">{documentTakeaways[document.id]}</p>}
          <div className="flex flex-wrap gap-x-4">
            {document.appointment_id && <Link className={relatedLink} href={appointmentHref(document.appointment_id)}>Related appointment</Link>}
            {document.treatment_plan_id && <Link className={relatedLink} href={`/patient/journey#${document.treatment_plan_id}`}>Related treatment plan</Link>}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        {(document.preview_text || document.preview_image_url) && (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" aria-label={`Read original: ${document.title}`}>Read original</Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogTitle>{document.title}</DialogTitle>
              <DialogDescription>{category} · Uploaded {formatDate(document.published_on)}</DialogDescription>
              {document.preview_image_url && (
                <Image unoptimized src={apiUrlFor(document.preview_image_url)} alt="Illustrative panoramic dental model" width={720} height={480} className="mt-4 h-auto w-full rounded-lg" />
              )}
              {document.preview_text && (
                <pre className="mt-4 rounded-lg border bg-background p-4 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap">{document.preview_text}</pre>
              )}
            </DialogContent>
          </Dialog>
        )}
        {document.download_url && (
          <a className={buttonClass({ variant: "secondary" })} aria-label={`Download ${document.title}`} href={apiUrlFor(document.download_url)}>
            <Download aria-hidden="true" className="size-4" /> Download
          </a>
        )}
        {!document.preview_text && !document.preview_image_url && !document.download_url && <p className="text-sm text-muted-foreground">No file available.</p>}
      </div>
    </li>
  );
}

export function DocumentCenter() {
  const { state, retry } = useApiResource("/api/patient/documents");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  useLinkedSection(state.status === "success");

  const documents = state.status === "success" ? state.data.filter((item) =>
    (kind === "all" || item.kind === kind)
    && `${item.title} ${labels[item.kind]}`.toLowerCase().includes(query.trim().toLowerCase()),
  ) : [];

  return (
    <>
      <PageHeader title="Documents" description="Find dental records and download fictional sample documents." />
      {state.status === "success" ? (
        <PortalSection title="Shared documents">
          <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
            <label className="grid gap-1.5 text-sm font-medium">
              Search documents
              <Input type="search" placeholder="Document name or category" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <PortalSelect label="Document category" value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="all">All categories</option>
              {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </PortalSelect>
          </div>
          {documents.length > 0 ? (
            <ul className="divide-y divide-border">{documents.map((document) => <DocumentRow key={document.id} document={document} />)}</ul>
          ) : <p className="text-sm text-muted-foreground">{state.data.length > 0 ? "No documents match these filters." : "No documents have been shared."}</p>}
        </PortalSection>
      ) : <RequestState failed={state.status === "error"} label="documents" retry={retry} />}
    </>
  );
}
