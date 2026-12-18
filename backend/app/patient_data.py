"""Read and summarize the demo records for the patient API."""

from . import demo_data as demo
from . import patient_models as models
from .scheduling import board


def get_profile() -> models.PatientProfile:
    born = demo.patient.date_of_birth
    as_of = demo.snapshot_on
    age = as_of.year - born.year - ((as_of.month, as_of.day) < (born.month, born.day))
    return models.PatientProfile(
        patient=demo.patient, age_years=age, practice=demo.practice, providers=list(demo.providers),
    )


def get_appointments() -> models.AppointmentHistory:
    appointments, recommendations = board.snapshot(demo.patient.id)
    ordered = sorted(appointments, key=lambda item: item.starts_at)
    return models.AppointmentHistory(
        upcoming=[item for item in ordered if item.status == models.AppointmentStatus.SCHEDULED],
        history=[item for item in reversed(ordered) if item.status != models.AppointmentStatus.SCHEDULED],
        recommendations=recommendations,
    )


def get_appointment(appointment_id: str) -> models.Appointment | None:
    appointments, _ = board.snapshot(demo.patient.id)
    return next((item for item in appointments if item.id == appointment_id), None)


def _treatment_milestones(plan_id: str) -> list[models.TreatmentMilestone]:
    return [item for item in demo.milestones if item.treatment_plan_id == plan_id]


def _treatment_summary(
    plan: models.TreatmentPlan, milestones: list[models.TreatmentMilestone]
) -> models.TreatmentSummary:
    completed_count = sum(item.status == models.MilestoneStatus.COMPLETED for item in milestones)
    if plan.aligner_progress:
        progress = round(100 * plan.aligner_progress.current_set / plan.aligner_progress.total_sets)
    else:
        progress = round(100 * completed_count / len(milestones)) if milestones else 0

    return models.TreatmentSummary(
        **plan.model_dump(),
        active_milestone=next((item for item in milestones if item.status == models.MilestoneStatus.ACTIVE), None),
        completed_milestone_count=completed_count,
        total_milestone_count=len(milestones),
        progress_percent=progress,
    )


def get_treatments() -> list[models.TreatmentSummary]:
    return [_treatment_summary(plan, _treatment_milestones(plan.id)) for plan in demo.treatments]


def _treatment_detail(plan: models.TreatmentPlan) -> models.TreatmentDetail:
    milestones = _treatment_milestones(plan.id)
    summary = _treatment_summary(plan, milestones)
    bookings, recommendations = board.snapshot(demo.patient.id)
    appointments = sorted(
        (item for item in bookings if item.treatment_plan_id == plan.id),
        key=lambda item: item.starts_at,
    )
    return models.TreatmentDetail(
        **summary.model_dump(), milestones=milestones,
        appointments=[_appointment_summary(item) for item in appointments],
        recommendations=[item for item in recommendations if item.treatment_plan_id == plan.id],
    )


def get_treatment_details() -> list[models.TreatmentDetail]:
    return [_treatment_detail(plan) for plan in demo.treatments]


def get_treatment(plan_id: str) -> models.TreatmentDetail | None:
    plan = next((item for item in demo.treatments if item.id == plan_id), None)
    return _treatment_detail(plan) if plan else None


def get_gallery() -> list[models.PhotoSession]:
    return sorted(demo.photo_sessions, key=lambda item: item.captured_on, reverse=True)


def get_finances() -> models.FinancialSummary:
    payments = sorted(demo.payments, key=lambda item: item.posted_on, reverse=True)
    total = sum(charge.amount_cents for charge in demo.charges)
    patient_paid = sum(item.amount_cents for item in payments if item.payer == models.Payer.PATIENT)
    insurance_paid = sum(item.amount_cents for item in payments if item.payer == models.Payer.INSURANCE)
    outstanding = total - patient_paid - insurance_paid
    remaining_estimate = max(demo.estimated_insurance_coverage_cents - insurance_paid, 0)

    return models.FinancialSummary(
        patient_id=demo.patient.id,
        currency="USD",
        insurance_plan_name=demo.insurance_plan_name,
        upcoming_payment=demo.next_payment,
        charges=list(demo.charges),
        payments=payments,
        total_cost_cents=total,
        total_paid_cents=patient_paid + insurance_paid,
        estimated_patient_responsibility_cents=max(total - demo.estimated_insurance_coverage_cents, 0),
        patient_paid_cents=patient_paid,
        insurance_paid_cents=insurance_paid,
        estimated_insurance_coverage_cents=demo.estimated_insurance_coverage_cents,
        estimated_insurance_remaining_cents=remaining_estimate,
        outstanding_balance_cents=outstanding,
        estimated_patient_balance_cents=max(outstanding - remaining_estimate, 0),
    )


def get_documents() -> list[models.Document]:
    return sorted(demo.documents, key=lambda item: item.published_on, reverse=True)


def get_document(document_id: str) -> models.Document | None:
    return next((item for item in demo.documents if item.id == document_id), None)


def _provider(provider_id: str) -> models.Provider:
    return next(item for item in demo.providers if item.id == provider_id)


def _appointment_summary(appointment: models.Appointment) -> models.AppointmentSummary:
    return models.AppointmentSummary(
        id=appointment.id, title=appointment.title, summary=appointment.summary, starts_at=appointment.starts_at,
        status=appointment.status, provider_name=_provider(appointment.provider_id).name,
        practice_name=demo.practice.name, time_zone=demo.practice.time_zone,
        can_reschedule=appointment.can_reschedule,
    )


def get_appointment_detail(appointment_id: str) -> models.AppointmentDetail | None:
    appointment = get_appointment(appointment_id)
    if appointment is None:
        return None

    next_visit = next(
        (
            item for item in get_appointments().upcoming
            if item.starts_at > appointment.starts_at
            and item.care_type == appointment.care_type
            and item.treatment_plan_id == appointment.treatment_plan_id
        ),
        None,
    )
    plan = next((item for item in demo.treatments if item.id == appointment.treatment_plan_id), None)
    return models.AppointmentDetail(
        **appointment.model_dump(), provider=_provider(appointment.provider_id), practice=demo.practice,
        treatment=_treatment_summary(plan, _treatment_milestones(plan.id)) if plan else None,
        next_appointment=_appointment_summary(next_visit) if next_visit else None,
        milestones=[
            item for item in demo.milestones
            if item.treatment_plan_id == appointment.treatment_plan_id
            and (item.appointment_id == appointment.id or appointment.id in item.related_appointment_ids)
        ],
        photo_sessions=[item for item in get_gallery() if item.appointment_id == appointment.id],
        documents=[item for item in get_documents() if item.appointment_id == appointment.id],
    )


def get_dashboard() -> models.PatientDashboard:
    appointments = get_appointments()
    upcoming = next(iter(appointments.upcoming), None)
    previous = next(
        (item for item in appointments.history if item.status == models.AppointmentStatus.COMPLETED), None
    )
    active_treatment = next((item for item in get_treatments() if item.status == models.TreatmentStatus.ACTIVE), None)
    recent_activity = sorted(demo.activity, key=lambda item: item.occurred_at, reverse=True)[:3]

    finances = get_finances()
    return models.PatientDashboard(
        patient=models.PatientSummary(
            id=demo.patient.id, first_name=demo.patient.first_name, last_name=demo.patient.last_name,
        ),
        time_zone=demo.practice.time_zone,
        currency=finances.currency,
        outstanding_balance_cents=finances.outstanding_balance_cents,
        estimated_patient_balance_cents=finances.estimated_patient_balance_cents,
        active_treatment=active_treatment,
        upcoming_appointment=_appointment_summary(upcoming) if upcoming else None,
        recommendations=appointments.recommendations,
        previous_appointment=_appointment_summary(previous) if previous else None,
        recent_activity=recent_activity,
    )
