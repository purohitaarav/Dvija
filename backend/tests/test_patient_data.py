import unittest
from datetime import date
from pathlib import Path

from app import demo_data as demo
from app import patient_data as data
from app.patient_models import MilestoneStatus, Payer, PhotoView


class PatientDataTests(unittest.TestCase):
    def test_appointments_and_dashboard_use_the_same_records(self):
        snapshot_on = demo.snapshot_on
        dashboard = data.get_dashboard()
        appointments = data.get_appointments()

        self.assertEqual(len(appointments.history), 9)
        self.assertEqual(len(appointments.upcoming), 1)
        history_dates = [item.starts_at for item in appointments.history]
        self.assertEqual(history_dates, sorted(history_dates, reverse=True))
        self.assertTrue(all(value.date() < snapshot_on for value in history_dates))
        self.assertTrue(all(item.starts_at.date() > snapshot_on for item in appointments.upcoming))
        self.assertEqual(dashboard.upcoming_appointment.id, appointments.upcoming[0].id)
        self.assertEqual(dashboard.previous_appointment.id, appointments.history[0].id)
        self.assertEqual(dashboard.patient.id, data.get_profile().patient.id)
        self.assertEqual(data.get_profile().age_years, 22)
        self.assertEqual(dashboard.upcoming_appointment.starts_at.date(), date(2027, 1, 12))
        self.assertEqual(dashboard.previous_appointment.starts_at.date(), date(2026, 12, 1))
        self.assertTrue(dashboard.upcoming_appointment.summary)
        self.assertEqual(
            dashboard.recent_activity,
            sorted(demo.activity, key=lambda item: item.occurred_at, reverse=True)[:3],
        )

    def test_braces_stage_and_checkpoint_progress_match_milestones(self):
        summary, = data.get_treatments()
        treatment = data.get_treatment(summary.id)
        self.assertEqual(data.get_dashboard().active_treatment, summary)
        self.assertEqual(treatment.total_milestone_count, len(treatment.milestones))
        self.assertEqual(
            treatment.completed_milestone_count,
            sum(item.status == MilestoneStatus.COMPLETED for item in treatment.milestones),
        )
        self.assertEqual({item.status for item in treatment.milestones}, set(MilestoneStatus))
        self.assertEqual(
            treatment.progress_percent,
            round(100 * treatment.completed_milestone_count / treatment.total_milestone_count),
        )
        self.assertEqual(treatment.total_milestone_count, 10)
        self.assertEqual(treatment.completed_milestone_count, 6)
        self.assertEqual(treatment.active_milestone.id, "milestone-bite")
        self.assertEqual(treatment.active_milestone.started_on, date(2026, 12, 1))
        self.assertIsNone(treatment.aligner_progress)
        self.assertIsNone(treatment.completed_on)
        self.assertGreater(treatment.estimated_completion_on, treatment.started_on)
        self.assertIsNone(data.get_treatment("missing-plan"))
        self.assertIsNone(data.get_appointment("missing-appointment"))

    def test_balances_distinguish_posted_payments_and_insurance_estimates(self):
        finances = data.get_finances()
        self.assertEqual(finances.total_cost_cents, sum(item.amount_cents for item in finances.charges))
        self.assertEqual(
            finances.patient_paid_cents,
            sum(item.amount_cents for item in finances.payments if item.payer == Payer.PATIENT),
        )
        self.assertEqual(
            finances.insurance_paid_cents,
            sum(item.amount_cents for item in finances.payments if item.payer == Payer.INSURANCE),
        )
        self.assertEqual(finances.total_cost_cents, 600_000)
        self.assertEqual(finances.estimated_patient_responsibility_cents, 400_000)
        self.assertEqual(finances.patient_paid_cents, 355_000)
        self.assertEqual(finances.insurance_paid_cents, 0)
        self.assertEqual(finances.outstanding_balance_cents, 245_000)
        self.assertEqual(finances.estimated_insurance_remaining_cents, 200_000)
        self.assertEqual(finances.estimated_patient_balance_cents, 45_000)
        self.assertEqual(data.get_dashboard().estimated_patient_balance_cents, finances.estimated_patient_balance_cents)
        self.assertEqual(
            finances.outstanding_balance_cents,
            finances.total_cost_cents - finances.patient_paid_cents - finances.insurance_paid_cents,
        )

    def test_detail_views_reference_available_demo_assets(self):
        fitting = data.get_appointment_detail("appt-04")
        self.assertEqual(fitting.provider.id, fitting.provider_id)
        self.assertEqual(fitting.next_appointment.id, "appt-10")
        self.assertTrue(fitting.aftercare)
        self.assertTrue(all(item.appointment_id == fitting.id for item in fitting.documents))
        baseline = data.get_appointment_detail("appt-01")
        self.assertEqual([session.id for session in baseline.photo_sessions], ["photos-consultation"])

        asset_directory = Path(demo.__file__).parent / "demo_photos"
        self.assertEqual(len(data.get_gallery()), 5)
        for session in data.get_gallery():
            milestone = next(item for item in demo.milestones if item.id == session.milestone_id)
            self.assertIn(session.appointment_id, [milestone.appointment_id, *milestone.related_appointment_ids])
            self.assertEqual(session.captured_on, data.get_appointment(session.appointment_id).starts_at.date())
            self.assertEqual({photo.view for photo in session.photos}, set(PhotoView))
            for photo in session.photos:
                self.assertTrue((asset_directory / Path(photo.image_url).name).is_file())
        for document in data.get_documents():
            self.assertEqual(document.download_url, f"/api/patient/documents/{document.id}/file")
            self.assertIn("DEMONSTRATION ONLY", document.preview_text)
            if document.preview_image_url:
                self.assertTrue((asset_directory / Path(document.preview_image_url).name).is_file())
        self.assertEqual(data.get_dashboard().outstanding_balance_cents, data.get_finances().outstanding_balance_cents)

    def test_related_records_reference_existing_ids(self):
        relationships = {
            "patient_id": {demo.patient.id},
            "practice_id": {demo.practice.id},
            "provider_id": {item.id for item in demo.providers},
            "primary_provider_id": {item.id for item in demo.providers},
            "treatment_plan_id": {item.id for item in demo.treatments},
            "appointment_id": {item.id for item in demo.appointments} | {item.id for item, _, _ in demo.scheduling_recommendations},
            "photo_session_id": {item.id for item in demo.photo_sessions},
            "milestone_id": {item.id for item in demo.milestones},
            "document_id": {item.id for item in demo.documents},
            "payment_id": {item.id for item in demo.payments},
        }
        collections = (
            demo.providers, demo.appointments, demo.treatments, demo.milestones,
            demo.photo_sessions, demo.documents, demo.payments, demo.activity,
        )

        notes = [item.provider_notes for item in data.get_appointments().history]
        self.assertEqual(len(notes), len(set(notes)))
        self.assertTrue(all(note and len(note.split()) <= 35 for note in notes))
        for appointment in data.get_appointments().history:
            detail = data.get_appointment_detail(appointment.id)
            self.assertTrue(detail.milestones and detail.procedures and detail.provider_notes and detail.aftercare)
            self.assertEqual(detail.treatment.id, detail.treatment_plan_id)
            self.assertEqual(detail.provider_notes, appointment.provider_notes)
        for milestone in demo.milestones:
            self.assertTrue(milestone.patient_instructions)
            self.assertTrue(set(milestone.related_appointment_ids) <= relationships["appointment_id"])

        for records in collections:
            self.assertEqual(len({item.id for item in records}), len(records))
        for record in (demo.patient, *demo.charges, *(item for records in collections for item in records)):
            with self.subTest(record=record):
                for key, value in record.model_dump(exclude_none=True).items():
                    if key in relationships:
                        self.assertIn(value, relationships[key])


if __name__ == "__main__":
    unittest.main()
