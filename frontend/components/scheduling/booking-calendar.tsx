"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import type { AppointmentRecommendation, AppointmentSlot } from "@/lib/patient-api-types";
import { formatDate } from "@/lib/portal-format";
import { cn } from "@/lib/utils";

function shiftMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

function calendarDate(instant: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date(instant));
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
}

export function BookingCalendar({ recommendation, slots, date, slot, selectDate, selectSlot }: {
  recommendation: AppointmentRecommendation;
  slots: AppointmentSlot[];
  date: string | null;
  slot: AppointmentSlot | null;
  selectDate: (date: string) => void;
  selectSlot: (slot: AppointmentSlot) => void;
}) {
  const { window, booked_at: bookedAt, time_zone: timeZone } = recommendation;
  const [month, setMonth] = useState((date ?? window.recommended_on).slice(0, 7));
  const start = new Date(`${month}-01T00:00:00Z`);
  const last = new Date(`${shiftMonth(month, 1)}-01T00:00:00Z`);
  last.setUTCDate(0);
  const offset = start.getUTCDay();
  const openDates = new Set(slots.map(item => item.date));
  const bookedDate = calendarDate(bookedAt, timeZone);

  return (
    <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-label="Appointment calendar" className="rounded-xl border bg-card p-3">
        <div className="mb-2 flex items-center justify-between gap-1">
          <Button icon variant="ghost" aria-label="Previous month" disabled={month <= window.earliest_on.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
          <p aria-live="polite" className="text-sm font-semibold">{formatDate(`${month}-01`, { month: "long", year: "numeric" })}</p>
          <Button icon variant="ghost" aria-label="Next month" disabled={month >= window.latest_on.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
            <span key={day} aria-hidden="true" className="pb-1 text-[10px] font-medium text-muted-foreground">{day}</span>
          ))}
          {Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
          {Array.from({ length: last.getUTCDate() }, (_, index) => {
            const day = index + 1;
            const value = `${month}-${String(day).padStart(2, "0")}`;
            const recommended = value === window.recommended_on;
            const booked = value === bookedDate;
            const chosen = date === value;
            const available = value >= window.earliest_on && value <= window.latest_on && openDates.has(value);
            return (
              <button
                type="button"
                key={value}
                aria-label={`${formatDate(value, { dateStyle: "full" })}${recommended ? ", recommended" : ""}${booked ? ", currently booked" : ""}${available ? "" : ", unavailable"}`}
                aria-pressed={chosen}
                disabled={!available}
                onClick={() => selectDate(value)}
                className={cn(
                  "relative grid min-h-11 min-w-0 place-items-center rounded-md text-sm font-medium tabular-nums motion-safe:transition-colors",
                  available ? "hover:bg-muted" : "text-muted-foreground/60",
                  booked && "border border-dashed border-primary",
                  recommended && "text-secondary",
                  chosen && "bg-primary-soft text-primary-text ring-1 ring-primary",
                )}
              >
                {day}
                {recommended && <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-secondary" />}
              </button>
            );
          })}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-label="Calendar key">
          <li className="flex items-center gap-1"><span aria-hidden="true" className="size-1.5 rounded-full bg-secondary" />Recommended</li>
          <li className="flex items-center gap-1"><span aria-hidden="true" className="size-3 rounded-sm border border-dashed border-primary" />Booked</li>
          <li className="flex items-center gap-1"><span aria-hidden="true" className="size-3 rounded-sm bg-primary-soft ring-1 ring-primary" />Selected</li>
        </ul>
      </section>
      <section aria-label="Available times" className="rounded-xl border bg-card p-3">
        <h3 className="text-sm font-semibold">Available times</h3>
        <p className="mt-1 text-xs text-muted-foreground">{date ? formatDate(date, { dateStyle: "full" }) : "Choose an available date"}</p>
        {date && (
          <div className="mt-3 grid max-h-52 grid-cols-2 gap-2 overflow-y-auto p-1">
            {slots.filter(item => item.date === date).map(item => (
              <button
                type="button" key={item.starts_at} aria-pressed={slot?.starts_at === item.starts_at}
                onClick={() => selectSlot(item)}
                className={buttonClass({ variant: slot?.starts_at === item.starts_at ? "primary" : "outline", className: "px-1 text-xs" })}
              >
                {formatDate(item.starts_at, { timeStyle: "short", timeZone })}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
