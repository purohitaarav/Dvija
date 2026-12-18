from datetime import date
from enum import StrEnum

from pydantic import AwareDatetime, BaseModel, Field, NonNegativeInt, PositiveInt, model_validator


class CareType(StrEnum):
    GENERAL_DENTISTRY = "general_dentistry"
    ORTHODONTICS = "orthodontics"


class AppointmentStatus(StrEnum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class TreatmentStatus(StrEnum):
    PLANNED = "planned"
    ACTIVE = "active"
    COMPLETED = "completed"


class MilestoneStatus(StrEnum):
    COMPLETED = "completed"
    ACTIVE = "active"
    UPCOMING = "upcoming"


class PhotoView(StrEnum):
    FRONT = "front"
    LEFT = "left"
    RIGHT = "right"
    UPPER_ARCH = "upper_arch"
    LOWER_ARCH = "lower_arch"


class Payer(StrEnum):
    PATIENT = "patient"
    INSURANCE = "insurance"


class DocumentType(StrEnum):
    TREATMENT_PLAN = "treatment_plan"
    VISIT_SUMMARY = "visit_summary"
    INSURANCE_ESTIMATE = "insurance_estimate"
    RECEIPT = "receipt"
    CONSENT = "consent"
    CARE_INSTRUCTIONS = "care_instructions"
    DIAGNOSTIC_IMAGE = "diagnostic_image"
    PAYMENT_AGREEMENT = "payment_agreement"


class ActivityType(StrEnum):
    TREATMENT = "treatment"
    APPOINTMENT = "appointment"
    GALLERY = "gallery"
    FINANCES = "finances"
    DOCUMENT = "document"


class PatientSummary(BaseModel):
    id: str
    first_name: str
    last_name: str


class Patient(PatientSummary):
    date_of_birth: date
    email: str | None = None
    practice_id: str
    primary_provider_id: str


class Practice(BaseModel):
    id: str
    name: str
    city: str
    region: str
    time_zone: str
    phone: str | None = None


class Provider(BaseModel):
    id: str
    practice_id: str
    name: str
    care_type: CareType


class Appointment(BaseModel):
    id: str
    patient_id: str
    practice_id: str
    provider_id: str
    treatment_plan_id: str | None = None
    care_type: CareType
    title: str
    starts_at: AwareDatetime
    duration_minutes: PositiveInt
    status: AppointmentStatus
    summary: str
    preparation: list[str] = Field(default_factory=list)
    procedures: list[str] = Field(default_factory=list)
    provider_notes: str | None = None
    aftercare: list[str] = Field(default_factory=list)
    can_reschedule: bool = False


class AlignerProgress(BaseModel):
    current_set: PositiveInt
    total_sets: PositiveInt

    @model_validator(mode="after")
    def check_total_sets(self) -> "AlignerProgress":
        if self.current_set > self.total_sets:
            raise ValueError("Current set must be within the prescribed set range")
        return self


class TreatmentPlan(BaseModel):
    id: str
    patient_id: str
    provider_id: str
    care_type: CareType
    title: str
    description: str
    status: TreatmentStatus
    started_on: date | None = None
    estimated_completion_on: date | None = None
    completed_on: date | None = None
    aligner_progress: AlignerProgress | None = None
    objectives: list[str] = Field(default_factory=list)
    patient_instructions: list[str] = Field(default_factory=list)


class TreatmentMilestone(BaseModel):
    id: str
    treatment_plan_id: str
    appointment_id: str | None = None
    title: str
    description: str
    status: MilestoneStatus
    estimated_on: date | None = None
    completed_on: date | None = None
    started_on: date | None = None
    related_appointment_ids: list[str] = Field(default_factory=list)
    patient_instructions: list[str] = Field(default_factory=list)


class ProgressPhoto(BaseModel):
    id: str
    view: PhotoView
    alt_text: str
    image_url: str | None = None


class PhotoSession(BaseModel):
    id: str
    patient_id: str
    treatment_plan_id: str
    appointment_id: str | None = None
    milestone_id: str | None = None
    captured_on: date
    title: str
    photos: list[ProgressPhoto]


class TreatmentCharge(BaseModel):
    treatment_plan_id: str
    description: str
    amount_cents: PositiveInt


class Payment(BaseModel):
    id: str
    patient_id: str
    treatment_plan_id: str
    posted_on: date
    payer: Payer
    description: str
    amount_cents: PositiveInt


class ScheduledPayment(BaseModel):
    due_on: date
    amount_cents: PositiveInt
    treatment_plan_id: str


class FinancialSummary(BaseModel):
    patient_id: str
    currency: str
    insurance_plan_name: str | None = None
    upcoming_payment: ScheduledPayment | None = None
    charges: list[TreatmentCharge]
    payments: list[Payment]
    total_cost_cents: NonNegativeInt
    patient_paid_cents: NonNegativeInt
    insurance_paid_cents: NonNegativeInt
    estimated_insurance_coverage_cents: NonNegativeInt = Field(
        description="Estimated total insurer contribution, including any amount already posted."
    )
    estimated_insurance_remaining_cents: NonNegativeInt
    outstanding_balance_cents: NonNegativeInt = Field(description="Charges less all posted payments.")
    estimated_patient_responsibility_cents: NonNegativeInt
    total_paid_cents: NonNegativeInt
    estimated_patient_balance_cents: NonNegativeInt = Field(
        description="Estimated outstanding amount after the remaining insurance estimate is applied."
    )


class Document(BaseModel):
    id: str
    patient_id: str
    practice_id: str
    provider_id: str | None = None
    appointment_id: str | None = None
    treatment_plan_id: str | None = None
    payment_id: str | None = None
    title: str
    kind: DocumentType
    published_on: date
    media_type: str
    download_url: str | None = None
    preview_text: str | None = None
    preview_image_url: str | None = None


class Activity(BaseModel):
    id: str
    patient_id: str
    occurred_at: AwareDatetime
    kind: ActivityType
    title: str
    appointment_id: str | None = None
    treatment_plan_id: str | None = None
    photo_session_id: str | None = None
    payment_id: str | None = None
    document_id: str | None = None


class PatientProfile(BaseModel):
    patient: Patient
    age_years: NonNegativeInt
    practice: Practice
    providers: list[Provider]


class SchedulingWindow(BaseModel):
    model_config = {"frozen": True}

    recommended_on: date
    earliest_on: date
    latest_on: date
    reason: str

    @model_validator(mode="after")
    def validate_window(self) -> "SchedulingWindow":
        if not self.earliest_on <= self.recommended_on <= self.latest_on:
            raise ValueError("The window must include the recommended date")
        return self


class AppointmentRecommendation(BaseModel):
    appointment_id: str
    treatment_plan_id: str | None
    milestone_id: str
    care_type: CareType
    title: str
    summary: str
    duration_minutes: PositiveInt
    provider_name: str
    time_zone: str
    window: SchedulingWindow
    practice_phone: str | None = None
    booked_at: AwareDatetime


class AppointmentSlot(BaseModel):
    date: date
    starts_at: AwareDatetime
    ends_at: AwareDatetime


class BookingChange(BaseModel):
    previous_starts_at: AwareDatetime
    starts_at: AwareDatetime
    changed_at: AwareDatetime


class AppointmentAvailability(BaseModel):
    recommendation: AppointmentRecommendation
    slots: list[AppointmentSlot]
    revision: NonNegativeInt
    history: tuple[BookingChange, ...]


class BookingRequest(BaseModel):
    model_config = {"extra": "forbid"}

    starts_at: AwareDatetime
    expected_revision: NonNegativeInt


class BookingConfirmation(BaseModel):
    appointment: Appointment
    change: BookingChange


class AppointmentHistory(BaseModel):
    upcoming: list[Appointment]
    history: list[Appointment]
    recommendations: list[AppointmentRecommendation] = Field(default_factory=list)


class AppointmentSummary(BaseModel):
    id: str
    title: str
    summary: str
    starts_at: AwareDatetime
    status: AppointmentStatus
    provider_name: str
    practice_name: str
    time_zone: str
    can_reschedule: bool = False


class TreatmentSummary(TreatmentPlan):
    active_milestone: TreatmentMilestone | None = None
    completed_milestone_count: NonNegativeInt
    total_milestone_count: NonNegativeInt
    progress_percent: int = Field(
        ge=0, le=100, description="Percentage of the aligner series reached, or milestones completed."
    )


class TreatmentDetail(TreatmentSummary):
    milestones: list[TreatmentMilestone]
    appointments: list[AppointmentSummary]
    recommendations: list[AppointmentRecommendation] = Field(default_factory=list)


class AppointmentDetail(Appointment):
    provider: Provider
    practice: Practice
    treatment: TreatmentSummary | None = None
    next_appointment: AppointmentSummary | None = None
    milestones: list[TreatmentMilestone]
    photo_sessions: list[PhotoSession]
    documents: list[Document]


class PatientDashboard(BaseModel):
    patient: PatientSummary
    time_zone: str
    currency: str
    outstanding_balance_cents: NonNegativeInt
    estimated_patient_balance_cents: NonNegativeInt
    active_treatment: TreatmentSummary | None
    upcoming_appointment: AppointmentSummary | None
    recommendations: list[AppointmentRecommendation] = Field(default_factory=list)
    previous_appointment: AppointmentSummary | None
    recent_activity: list[Activity]


class NotFoundResponse(BaseModel):
    detail: str
