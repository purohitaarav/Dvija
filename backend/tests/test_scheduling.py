import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from threading import Barrier

from app import demo_data as demo
from app.patient_models import BookingRequest
from app.scheduling import SchedulingBoard, SchedulingError


NOW = demo.local_time("2026-12-18T12:00")
PATIENT = demo.patient.id


def book(board, appointment_id, time, revision=0, now=NOW):
    return board.book(appointment_id, PATIENT, BookingRequest(
        starts_at=demo.local_time(time), expected_revision=revision,
    ), now)


class SchedulingTests(unittest.TestCase):
    def setUp(self):
        self.board = SchedulingBoard()

    def test_an_unbooked_recommendation_cannot_be_booked_by_the_patient(self):
        appointment, milestone, window = demo.scheduling_recommendations[0]
        unbooked = appointment.model_copy(update={"id": "unbooked"})
        board = SchedulingBoard(recommendations=((unbooked, milestone, window),))

        self.assertEqual(board.snapshot(PATIENT, NOW)[1], [])
        with self.assertRaisesRegex(SchedulingError, "Only upcoming bookings"):
            board.availability(unbooked.id, PATIENT, NOW)
        with self.assertRaisesRegex(SchedulingError, "Only upcoming bookings"):
            book(board, unbooked.id, "2027-01-05T09:00")
        self.assertFalse(any(item.id == unbooked.id for item in board.snapshot(PATIENT, NOW)[0]))

    def test_boundaries_and_repeated_moves_use_original_recommendation(self):
        original = self.board.availability("appt-10", PATIENT, NOW)
        self.assertEqual(min(item.date for item in original.slots), date(2027, 1, 5))
        self.assertEqual(max(item.date for item in original.slots), date(2027, 1, 19))
        first = book(self.board, "appt-10", "2027-01-05T09:00")
        second = book(self.board, "appt-10", "2027-01-19T09:00", revision=1)
        self.assertEqual(second.change.previous_starts_at, first.change.starts_at)
        with self.assertRaisesRegex(SchedulingError, "original recommended window"):
            book(self.board, "appt-10", "2027-01-20T09:00", revision=2)
        after = self.board.availability("appt-10", PATIENT, NOW)
        self.assertEqual(after.recommendation.window, original.recommendation.window)
        self.assertEqual(after.recommendation.booked_at, second.change.starts_at)
        self.assertEqual(after.history, (first.change, second.change))

    def test_unavailable_and_past_slots_leave_booking_unchanged(self):
        now = demo.local_time("2027-01-07T10:00")
        before = self.board.availability("appt-10", PATIENT, now)
        for stamp, message in (
            ("2027-01-07T09:30", "future"),
            ("2027-01-11T13:00", "unavailable"),
            ("2027-01-10T09:00", "unavailable"),
            ("2027-01-12T10:30", "unavailable"),
        ):
            with self.subTest(stamp=stamp), self.assertRaisesRegex(SchedulingError, message):
                book(self.board, "appt-10", stamp, now=now)
        self.assertEqual(self.board.availability("appt-10", PATIENT, now), before)

    def test_ownership_and_eligibility_checked_on_read_and_write(self):
        request = BookingRequest(starts_at=demo.local_time("2027-01-05T09:00"), expected_revision=0)
        for appointment_id, patient in (("appt-10", "other-patient"), ("appt-09", PATIENT), ("missing", PATIENT)):
            with self.subTest(appointment_id=appointment_id, patient=patient):
                with self.assertRaises(SchedulingError) as rejected:
                    self.board.availability(appointment_id, patient, NOW)
                self.assertEqual(rejected.exception.status, 404)
                with self.assertRaises(SchedulingError) as rejected:
                    self.board.book(appointment_id, patient, request, NOW)
                self.assertEqual(rejected.exception.status, 404)

    def test_custom_window_can_have_no_suitable_slots(self):
        original, stage, _ = demo.scheduling_recommendations[0]
        window = demo.recommended_window(date(2027, 1, 18), "Fictional note", days_before=0, days_after=0)
        board = SchedulingBoard(recommendations=((original, stage, window),))
        available = board.availability(original.id, PATIENT, NOW)
        self.assertEqual(available.slots, [])
        self.assertEqual(available.recommendation.window.earliest_on, available.recommendation.window.latest_on)
        with self.assertRaisesRegex(SchedulingError, "original recommended window"):
            book(board, original.id, "2027-01-19T09:00")

    def test_same_patient_overlap_is_rejected_for_different_providers(self):
        first, stage, window = demo.scheduling_recommendations[0]
        overlap = first.model_copy(update={
            "id": "other-visit", "provider_id": "other-provider",
            "starts_at": first.starts_at - timedelta(minutes=30),
        })
        board = SchedulingBoard(appointments=(*demo.appointments, overlap), recommendations=((first, stage, window),))
        with self.assertRaisesRegex(SchedulingError, "unavailable"):
            book(board, first.id, "2027-01-12T10:00")

    def test_competing_requests_cannot_book_overlapping_provider_slots(self):
        first, milestone, window = demo.scheduling_recommendations[0]
        another_patient = first.model_copy(update={
            "id": "other-patient-visit", "patient_id": "other-patient", "starts_at": first.starts_at + timedelta(hours=3),
        })
        board = SchedulingBoard(
            appointments=(*demo.appointments, another_patient),
            recommendations=((first, milestone, window), (another_patient, milestone, window)),
        )
        barrier = Barrier(2)

        def attempt(appointment, stamp):
            barrier.wait()
            try:
                board.book(appointment.id, appointment.patient_id, BookingRequest(
                    starts_at=demo.local_time(stamp), expected_revision=0,
                ), NOW)
                return 200
            except SchedulingError as error:
                return error.status

        with ThreadPoolExecutor(max_workers=2) as executor:
            one = executor.submit(attempt, first, "2027-01-05T09:00")
            two = executor.submit(attempt, another_patient, "2027-01-05T09:30")
            self.assertEqual(sorted([one.result(), two.result()]), [200, 409])


if __name__ == "__main__":
    unittest.main()
