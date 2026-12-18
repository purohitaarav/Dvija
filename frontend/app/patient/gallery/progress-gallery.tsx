"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { PortalSelect } from "@/components/portal/portal-select";
import { RequestState } from "@/components/portal/request-state";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useApiResource } from "@/hooks/use-api-resource";
import { useLinkedSection } from "@/hooks/use-linked-section";
import { apiUrlFor } from "@/lib/api";
import type { PhotoSession, PhotoView, ProgressPhoto } from "@/lib/patient-api-types";
import { appointmentHref, formatDate } from "@/lib/portal-format";
import { cn } from "@/lib/utils";

const views: Record<PhotoView, string> = {
  front: "Frontal",
  left: "Left lateral",
  right: "Right lateral",
  upper_arch: "Upper arch",
  lower_arch: "Lower arch",
};

function PhotoImage({ photo, className, decorative = false }: {
  photo: ProgressPhoto;
  className?: string;
  decorative?: boolean;
}) {
  if (!photo.image_url) return null;

  return (
    <Image
      unoptimized
      src={apiUrlFor(photo.image_url)}
      alt={decorative ? "" : photo.alt_text}
      width={720}
      height={480}
      className={cn("aspect-[3/2] h-auto w-full object-contain", className)}
    />
  );
}

function Comparison({ sessions }: { sessions: PhotoSession[] }) {
  const [view, setView] = useState<PhotoView>("front");
  const [earlierId, setEarlierId] = useState("");
  const [laterId, setLaterId] = useState("");
  const [mode, setMode] = useState<"side-by-side" | "slider">("side-by-side");
  const [reveal, setReveal] = useState(50);

  const candidates = sessions.flatMap((session) => {
    const photo = session.photos.find((item) => item.view === view && item.image_url);
    return photo ? [{ session, photo }] : [];
  }).sort((a, b) => a.session.captured_on.localeCompare(b.session.captured_on));

  function laterSessions(before: PhotoSession) {
    return candidates.filter(({ session }) => session.treatment_plan_id === before.treatment_plan_id && session.captured_on > before.captured_on);
  }

  const earlierOptions = candidates.filter(({ session }) => laterSessions(session).length > 0);
  const before = earlierOptions.find(({ session }) => session.id === earlierId) ?? earlierOptions[0];
  const laterOptions = before ? laterSessions(before.session) : [];
  const after = laterOptions.find(({ session }) => session.id === laterId) ?? laterOptions.at(-1);

  return (
    <PortalSection title="Compare progress">
      <div className="grid gap-3 sm:grid-cols-3">
        <PortalSelect label="Photo category" value={view} onChange={(event) => setView(event.target.value as PhotoView)}>
          {Object.entries(views).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </PortalSelect>
        <PortalSelect label="Before session" value={before?.session.id ?? ""} disabled={!before} onChange={(event) => setEarlierId(event.target.value)}>
          {!before && <option value="">No match</option>}
          {earlierOptions.map(({ session }) => <option key={session.id} value={session.id}>{formatDate(session.captured_on)}</option>)}
        </PortalSelect>
        <PortalSelect label="After session" value={after?.session.id ?? ""} disabled={!after} onChange={(event) => setLaterId(event.target.value)}>
          {!after && <option value="">No match</option>}
          {laterOptions.map(({ session }) => <option key={session.id} value={session.id}>{formatDate(session.captured_on)}</option>)}
        </PortalSelect>
      </div>
      {before && after ? (
        <div className="mt-4">
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            You’re comparing {views[view].toLowerCase()} views from {before.session.title} and {after.session.title}. These illustrations show the recorded stages. Use the linked visits to understand what your care team documented.
          </p>
          <fieldset className="mb-4 flex flex-wrap gap-x-5 gap-y-1">
            <legend className="sr-only">Comparison mode</legend>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="comparison-mode" checked={mode === "side-by-side"} onChange={() => setMode("side-by-side")} className="accent-primary" /> Side by side
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="comparison-mode" checked={mode === "slider"} onChange={() => setMode("slider")} className="accent-primary" /> Before-and-after slider
            </label>
          </fieldset>
          {mode === "side-by-side" ? (
            <div className="grid grid-cols-2 gap-3">
              {[before, after].map(({ session, photo }, index) => (
                <figure key={session.id} className="min-w-0 overflow-hidden rounded-lg border">
                  <PhotoImage photo={photo} />
                  <figcaption className="px-3 py-2 text-sm"><span className="font-medium">{index === 0 ? "Before" : "After"}</span> · {formatDate(session.captured_on)}<span className="mt-1 block text-muted-foreground">{session.title}</span></figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl">
              <div className="relative overflow-hidden rounded-lg border" role="img" aria-label={`Before: ${before.photo.alt_text}; after: ${after.photo.alt_text}`}>
                <PhotoImage photo={after.photo} decorative />
                <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }} aria-hidden="true">
                  <PhotoImage photo={before.photo} decorative />
                </div>
                <div className="absolute inset-y-0 border-l-2 border-white shadow" style={{ left: `${reveal}%` }} aria-hidden="true" />
              </div>
              <label className="mt-3 grid gap-1 text-sm font-medium">
                Reveal before image
                <input type="range" className="h-11 w-full accent-primary" min={0} max={100} value={reveal} onChange={(event) => setReveal(event.target.valueAsNumber)} />
              </label>
              <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
                <span>Before · {formatDate(before.session.captured_on)}</span>
                <span>After · {formatDate(after.session.captured_on)}</span>
              </div>
            </div>
          )}
        </div>
      ) : <p className="mt-4 text-sm text-muted-foreground">Two sessions with the same view and treatment plan are needed for comparison.</p>}
    </PortalSection>
  );
}

function PhotoThumbnail({ photo, session }: { photo: ProgressPhoto; session: PhotoSession }) {
  if (!photo.image_url) return null;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" aria-label={`Preview ${views[photo.view]} · ${session.title}`} className="w-full overflow-hidden rounded-lg border text-left hover:bg-background">
          <PhotoImage photo={photo} decorative />
          <span className="flex min-h-11 items-center px-3 text-sm font-medium">{views[photo.view]}</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogTitle>{session.title} · {views[photo.view]}</DialogTitle>
        <DialogDescription>Demonstration illustration · {formatDate(session.captured_on)}</DialogDescription>
        <PhotoImage photo={photo} className="mt-4 rounded-lg" />
      </DialogContent>
    </Dialog>
  );
}

export function ProgressGallery() {
  const photos = useApiResource("/api/patient/gallery");
  const visits = useApiResource("/api/patient/appointments");
  const ready = photos.state.status === "success" && visits.state.status === "success";
  useLinkedSection(ready);

  if (photos.state.status !== "success" || visits.state.status !== "success") {
    return (
      <>
        <PageHeader title="Progress Gallery" description="Browse and compare progress sessions." />
        <RequestState failed={photos.state.status === "error" || visits.state.status === "error"} label="the gallery" retry={() => { photos.retry(); visits.retry(); }} />
      </>
    );
  }

  const sessions = photos.state.data;
  const appointments = [...visits.state.data.upcoming, ...visits.state.data.history];

  return (
    <>
      <PageHeader title="Progress Gallery" description="Browse and compare illustrated progress sessions. The images are fictional dental models." aside={<Badge>Demo images</Badge>} />
      {sessions.length > 0 ? (
        <div className="grid gap-5">
          <Comparison sessions={sessions} />
          {sessions.map((session) => {
            const visit = appointments.find(({ id }) => id === session.appointment_id);
            const availablePhotos = session.photos.filter(({ image_url }) => image_url);
            return (
              <PortalSection title={session.title} key={session.id} id={session.id}>
                <p className="text-sm text-muted-foreground"><time dateTime={session.captured_on}>{formatDate(session.captured_on)}</time></p>
                {visit && <p className="mt-2 max-w-prose text-sm leading-relaxed">From your appointment record: {visit.summary}</p>}
                {visit && (
                  <Link href={appointmentHref(visit.id)} className="inline-flex min-h-11 items-center text-sm text-secondary underline underline-offset-4">{visit.title}</Link>
                )}
                {session.milestone_id && (
                  <Link href={`/patient/journey#${session.milestone_id}`} className="ml-3 inline-flex min-h-11 items-center text-sm text-secondary underline underline-offset-4">View treatment milestone</Link>
                )}
                {availablePhotos.length > 0 ? (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {availablePhotos.map((photo) => <PhotoThumbnail key={photo.id} photo={photo} session={session} />)}
                  </div>
                ) : <p className="mt-3 text-sm text-muted-foreground">No image files are available for this session.</p>}
              </PortalSection>
            );
          })}
        </div>
      ) : <PortalSection title="Photo sessions"><p className="text-sm text-muted-foreground">No progress sessions have been shared.</p></PortalSection>}
    </>
  );
}
