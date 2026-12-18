"use client";

import { CalendarDays, Check, Phone } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Conversation } from "@/components/education/conversation";
import { RequestState } from "@/components/portal/request-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApiResource } from "@/hooks/use-api-resource";
import { ApiRequestError, bookAppointment, schedulingPath } from "@/lib/api";
import { appointmentUpdated } from "@/lib/appointment-updates";
import { schedulingQuestions } from "@/lib/education/mock-assistant";
import type { AppointmentAvailability, AppointmentRecommendation, AppointmentSlot, BookingConfirmation } from "@/lib/patient-api-types";
import { careLabels, formatDate, visitDateTime } from "@/lib/portal-format";
import { useAssistant } from "@/components/education/assistant-context";
import { BookingCalendar } from "./booking-calendar";

const SchedulingContext = createContext<((id: string) => void) | null>(null);

export function SchedulingProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);

  return (
    <SchedulingContext.Provider value={setId}>
      {children}
      {id && <SchedulingDialog key={id} id={id} close={() => setId(null)} />}
    </SchedulingContext.Provider>
  );
}

export function ScheduleButton({ id }: { id: string }) {
  const open = useContext(SchedulingContext);

  return (
    <Button variant="outline" onClick={() => open?.(id)}>
      <CalendarDays aria-hidden="true" className="size-4" />
      Reschedule
    </Button>
  );
}

function PracticeContact({ phone }: { phone: string | null }) {
  return phone ? (
    <a href={`tel:${phone}`} className={buttonClass({ variant: "outline" })}>
      <Phone aria-hidden="true" className="size-4" /> Contact practice
    </a>
  ) : <p className="text-sm text-muted-foreground">Contact the practice to discuss dates.</p>;
}

function SchedulingEducation({ id, reason }: { id: string; reason: string }) {
  const { send, getMessages } = useAssistant();
  const context = { kind: "scheduling", appointmentId: id } as const;
  const last = getMessages(context).at(-1);

  return (
    <details className="rounded-xl border bg-card px-4 py-3">
      <summary className="cursor-pointer rounded text-sm font-semibold">Why this timing matters</summary>
      <p className="mt-3 text-sm leading-relaxed">{reason}</p>
      <ul aria-label="Questions about booking" className="my-3 flex flex-wrap gap-2">
        {schedulingQuestions.map(question => (
          <li key={question} className="max-w-full">
            <Button variant="secondary" className="h-auto max-w-full whitespace-normal py-2 text-left" disabled={Boolean(last && !last.reply)} onClick={() => send(context, question)}>
              {question}
            </Button>
          </li>
        ))}
      </ul>
      {last && <Conversation context={context} />}
    </details>
  );
}

function SchedulingDialog({ id, close }: { id: string; close: () => void }) {
  const { state, retry } = useApiResource(schedulingPath(id));
  const [confirmation, setConfirmation] = useState<{ result: BookingConfirmation; recommendation: AppointmentRecommendation } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  return (
    <Dialog open onOpenChange={open => { if (!open && !submitting) close(); }}>
      <DialogContent className="max-w-2xl" onEscapeKeyDown={event => { if (submitting) event.preventDefault(); }} onInteractOutside={event => { if (submitting) event.preventDefault(); }}>
        <DialogTitle>{confirmation ? "Appointment rescheduled" : "Reschedule appointment"}</DialogTitle>
        <DialogDescription>Demo appointment · Originally booked by the practice</DialogDescription>
        {confirmation ? (
          <div className="mt-5 space-y-4" role="status">
            <div className="rounded-xl bg-primary-soft p-4">
              <Check aria-hidden="true" className="size-5 text-primary-text" />
              <p className="mt-2 font-semibold">{confirmation.result.appointment.title}</p>
              <p className="mt-1 text-sm">{visitDateTime(confirmation.result.change.starts_at, confirmation.recommendation.time_zone)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{confirmation.recommendation.provider_name} · {confirmation.recommendation.duration_minutes} min</p>
            </div>
            <p className="text-sm">Moved from {visitDateTime(confirmation.result.change.previous_starts_at, confirmation.recommendation.time_zone)}.</p>
            <Button onClick={close}>Done</Button>
          </div>
        ) : state.status === "success" ? (
          <BookingForm
            key={state.data.revision}
            availability={state.data}
            submitting={submitting}
            setSubmitting={setSubmitting}
            confirm={result => { setConfirmation({ result, recommendation: state.data.recommendation }); appointmentUpdated(); }}
            refresh={() => { appointmentUpdated(); retry(); }}
          />
        ) : (
          <div className="mt-4">
            <RequestState failed={state.status === "error"} label="appointment availability" retry={retry} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BookingForm({ availability, submitting, setSubmitting, confirm, refresh }: {
  availability: AppointmentAvailability;
  submitting: boolean;
  setSubmitting: (value: boolean) => void;
  confirm: (result: BookingConfirmation) => void;
  refresh: () => void;
}) {
  const { recommendation, slots, revision } = availability;
  const { window, time_zone: timeZone, booked_at: bookedAt } = recommendation;
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<AppointmentSlot | null>(null);
  const [review, setReview] = useState(false);
  const [failure, setFailure] = useState("");

  async function saveBooking() {
    if (submitting || !slot) return;
    if (!slots.some(item => item.starts_at === slot.starts_at) || slot.date < window.earliest_on
      || slot.date > window.latest_on || new Date(slot.starts_at).getTime() <= Date.now()) {
      setFailure("This time is no longer available. Refresh availability to choose another time.");
      return;
    }

    setSubmitting(true);
    setFailure("");
    try {
      confirm(await bookAppointment(recommendation.appointment_id, slot.starts_at, revision));
    } catch (error) {
      setFailure(error instanceof ApiRequestError ? error.message : "Couldn’t confirm the booking. Refresh availability to check the current booking before retrying.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-4 grid gap-4">
      <div className="rounded-xl bg-primary-soft p-4">
        <h3 className="font-semibold">{recommendation.title}</h3>
        <p className="mt-1 text-sm">{careLabels[recommendation.care_type]} · {recommendation.provider_name} · {recommendation.duration_minutes} min</p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-primary-text">Recommended date</dt><dd className="font-medium">{formatDate(window.recommended_on)}</dd></div>
          <div><dt className="text-primary-text">Permitted window</dt><dd className="font-medium">{formatDate(window.earliest_on)} to {formatDate(window.latest_on)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-primary-text">Currently booked</dt><dd className="font-medium">{visitDateTime(bookedAt, timeZone)}</dd></div>
        </dl>
      </div>
      <p className="text-xs text-muted-foreground">Times are shown in the practice time zone ({timeZone}).</p>
      {review && slot ? (
        <div className="rounded-xl border p-4">
          <Badge variant="info">Review before confirming</Badge>
          <p className="mt-2 font-semibold">{visitDateTime(slot.starts_at, timeZone)}</p>
          <p className="mt-1 text-sm">{recommendation.provider_name} · {recommendation.duration_minutes} min</p>
          <p className="mt-2 text-sm text-muted-foreground">Your current time stays booked until the new time is confirmed.</p>
        </div>
      ) : (
        <BookingCalendar recommendation={recommendation} slots={slots} date={date} slot={slot} selectDate={value => { setDate(value); setSlot(null); }} selectSlot={setSlot} />
      )}
      {failure && (
        <div className="rounded-lg border p-3 text-sm">
          <p role="alert" className="text-danger">{failure}</p>
          <Button variant="ghost" onClick={() => { setReview(false); setSlot(null); setFailure(""); refresh(); }}>Refresh availability</Button>
        </div>
      )}
      {!slots.length ? (
        <div className="space-y-2">
          <p className="text-sm">No suitable times are available within this window.</p>
          <PracticeContact phone={recommendation.practice_phone} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {review && <Button variant="ghost" disabled={submitting} onClick={() => { setReview(false); setFailure(""); }}>Back to times</Button>}
          <Button disabled={!slot || submitting || Boolean(failure)} onClick={review ? saveBooking : () => setReview(true)}>
            {submitting ? "Confirming…" : review ? "Confirm reschedule" : "Review appointment"}
          </Button>
        </div>
      )}
      <SchedulingEducation id={recommendation.appointment_id} reason={window.reason} />
    </div>
  );
}
