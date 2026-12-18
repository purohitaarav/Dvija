"""Single-process booking store for the fictional practice."""

from datetime import UTC, datetime, time, timedelta
from threading import RLock
from typing import NamedTuple

from . import demo_data as demo
from . import patient_models as models


class SchedulingError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


class Booking(NamedTuple):
    appointment: models.Appointment
    history: tuple[models.BookingChange, ...] = ()


class SchedulingBoard:
    def __init__(self, appointments=demo.appointments, recommendations=demo.scheduling_recommendations,
                 provider_busy=demo.provider_busy):
        self._lock = RLock()
        self._bookings = {item.id: Booking(item) for item in appointments}
        self._recommendations = {item.id: (item, milestone_id, window) for item, milestone_id, window in recommendations}
        self._provider_busy = provider_busy
        self._provider_names = {provider.id: provider.name for provider in demo.providers}

    def _permitted(self, appointment, window, patient_id, now):
        booking = self._bookings.get(appointment.id)
        return (
            appointment.patient_id == patient_id
            and window.latest_on >= now.astimezone(demo.time_zone).date()
            and booking is not None
            and booking.appointment.patient_id == patient_id
            and booking.appointment.status == models.AppointmentStatus.SCHEDULED
            and booking.appointment.starts_at > now
        )

    def _view(self, appointment, milestone_id, window):
        booking = self._bookings[appointment.id]
        return models.AppointmentRecommendation(
            appointment_id=appointment.id, treatment_plan_id=appointment.treatment_plan_id,
            milestone_id=milestone_id, care_type=appointment.care_type, title=appointment.title, summary=appointment.summary,
            duration_minutes=appointment.duration_minutes, provider_name=self._provider_names[appointment.provider_id],
            time_zone=demo.practice.time_zone, window=window, practice_phone=demo.practice.phone,
            booked_at=booking.appointment.starts_at,
        )

    def snapshot(self, patient_id, now=None):
        now = now or datetime.now(UTC)
        with self._lock:
            recommendations = [
                self._view(appointment, milestone_id, window)
                for appointment, milestone_id, window in self._recommendations.values()
                if self._permitted(appointment, window, patient_id, now)
            ]
            allowed = {item.appointment_id for item in recommendations}
            appointments = [
                booking.appointment.model_copy(update={"can_reschedule": booking.appointment.id in allowed})
                for booking in self._bookings.values()
                if booking.appointment.patient_id == patient_id
            ]
            return appointments, recommendations

    def _resolve(self, appointment_id, patient_id, now):
        record = self._recommendations.get(appointment_id)
        if record is None or record[0].patient_id != patient_id:
            raise SchedulingError(404, "Scheduling recommendation not found.")
        appointment, _, window = record
        if not self._permitted(appointment, window, patient_id, now):
            raise SchedulingError(409, "Only upcoming bookings can be moved online. Contact the practice for help.")
        return record

    def _slots(self, appointment, window, now):
        duration = timedelta(minutes=appointment.duration_minutes)
        blocked = list(self._provider_busy.get(appointment.provider_id, ()))
        for booking in self._bookings.values():
            other = booking.appointment
            if other.id != appointment.id and other.status == models.AppointmentStatus.SCHEDULED and (
                other.provider_id == appointment.provider_id or other.patient_id == appointment.patient_id
            ):
                blocked.append((other.starts_at, other.starts_at + timedelta(minutes=other.duration_minutes)))
        current = self._bookings[appointment.id]

        day = max(window.earliest_on, now.astimezone(demo.time_zone).date())
        while day <= window.latest_on:
            if day.weekday() < 5:
                for opening, closing in ((9, 12), (13, 17)):
                    starts = datetime.combine(day, time(opening), demo.time_zone)
                    close = datetime.combine(day, time(closing), demo.time_zone)
                    while starts + duration <= close:
                        ends = starts + duration
                        if (
                            starts > now
                            and starts != current.appointment.starts_at
                            and not any(starts < busy_end and busy_start < ends for busy_start, busy_end in blocked)
                        ):
                            yield models.AppointmentSlot(date=day, starts_at=starts, ends_at=ends)
                        starts += timedelta(minutes=30)
            day += timedelta(days=1)

    def availability(self, appointment_id, patient_id, now=None):
        with self._lock:
            now = now or datetime.now(UTC)
            appointment, milestone_id, window = self._resolve(appointment_id, patient_id, now)
            history = self._bookings[appointment_id].history
            return models.AppointmentAvailability(
                recommendation=self._view(appointment, milestone_id, window),
                slots=list(self._slots(appointment, window, now)), revision=len(history), history=history,
            )

    def book(self, appointment_id, patient_id, request, now=None):
        with self._lock:
            now = now or datetime.now(UTC)
            appointment, _, window = self._resolve(appointment_id, patient_id, now)
            current = self._bookings[appointment_id]
            history = current.history
            if request.expected_revision != len(history):
                raise SchedulingError(409, "This booking changed. Refresh availability before trying again.")

            starts_at = request.starts_at.astimezone(demo.time_zone)
            if not window.earliest_on <= starts_at.date() <= window.latest_on:
                raise SchedulingError(422, "Choose a date inside the original recommended window.")
            if starts_at <= now:
                raise SchedulingError(422, "Choose an appointment time in the future.")
            slot = next((item for item in self._slots(appointment, window, now) if item.starts_at == starts_at), None)
            if slot is None:
                raise SchedulingError(409, "This time is unavailable. Refresh availability and choose another slot.")

            change = models.BookingChange(
                previous_starts_at=current.appointment.starts_at,
                starts_at=slot.starts_at, changed_at=now,
            )
            updated = current.appointment.model_copy(update={
                "starts_at": slot.starts_at, "status": models.AppointmentStatus.SCHEDULED, "can_reschedule": True,
            })
            self._bookings[appointment_id] = Booking(updated, (*history, change))
            return models.BookingConfirmation(appointment=updated, change=change)


board = SchedulingBoard()
