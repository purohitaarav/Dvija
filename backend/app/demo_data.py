"""All records are fictional. The demo snapshot is December 18, 2026."""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from . import patient_models as models

snapshot_on = date(2026, 12, 18)

practice = models.Practice(
    id="practice-summit", name="Summit Dental & Orthodontics",
    city="Brookhaven", region="NY", time_zone="America/New_York", phone="+1-631-555-0142",
)
orthodontist = models.Provider(
    id="provider-maya-patel", practice_id=practice.id,
    name="Dr. Maya Patel", care_type=models.CareType.ORTHODONTICS,
)
providers = (orthodontist,)
patient = models.Patient(
    id="patient-jordan-davis", first_name="Jordan", last_name="Davis",
    date_of_birth=date(2004, 2, 18), email="jordan.davis@example.com",
    practice_id=practice.id, primary_provider_id=orthodontist.id,
)

treatment = models.TreatmentPlan(
    id="plan-metal-braces-01", patient_id=patient.id, provider_id=orthodontist.id,
    care_type=models.CareType.ORTHODONTICS, title="Traditional metal braces",
    description="Fixed metal braces with a staged plan for alignment, leveling, bite correction, and retention.",
    status=models.TreatmentStatus.ACTIVE, started_on=date(2026, 3, 10),
    estimated_completion_on=date(2027, 10, 26),
    objectives=["Correct dental crowding.", "Reduce the overbite.", "Improve tooth alignment."],
    patient_instructions=[
        "Follow the care and elastic instructions reviewed with Dr. Patel.",
        "Bring your elastic packet and any questions about your braces to each adjustment.",
        "Contact the practice about broken brackets, a poking wire, or questions about your elastic pattern.",
    ],
)
treatments = (treatment,)
time_zone = ZoneInfo(practice.time_zone)


def local_time(value: str) -> datetime:
    return datetime.fromisoformat(value).replace(tzinfo=time_zone)


def demo_visit(
    id: str, when: str, minutes: int, title: str, summary: str, *,
    procedures: tuple[str, ...] = (), notes: str | None = None,
    aftercare: tuple[str, ...] = (), preparation: tuple[str, ...] = (),
    status: models.AppointmentStatus = models.AppointmentStatus.COMPLETED,
) -> models.Appointment:
    return models.Appointment(
        id=id, patient_id=patient.id, practice_id=practice.id, provider_id=orthodontist.id,
        treatment_plan_id=treatment.id, care_type=treatment.care_type, title=title,
        starts_at=local_time(when), duration_minutes=minutes, status=status, summary=summary,
        procedures=list(procedures), provider_notes=notes, aftercare=list(aftercare),
        preparation=list(preparation),
    )


appointments = (
    demo_visit(
        "appt-01", "2026-03-10T10:00", 45, "Initial orthodontic consultation",
        "We discussed how metal braces could address crowding, overbite, and the position of your teeth.",
        procedures=("Orthodontic exam", "Bite assessment", "Baseline photographs"),
        notes="Moderate anterior crowding and increased overbite. Comprehensive orthodontic treatment discussed. Diagnostic records scheduled.",
        aftercare=("Bring questions about the proposed treatment options to the records visit.",),
    ),
    demo_visit(
        "appt-02", "2026-03-17T09:30", 40, "Diagnostic X-rays and impressions",
        "We took panoramic and side-view X-rays and scanned your teeth to plan treatment.",
        procedures=("Panoramic X-ray", "Cephalometric X-ray", "Digital impressions"),
        notes="Panoramic and cephalometric X-rays obtained. Digital impressions acquired for treatment planning.",
        aftercare=("Review the shared records with Dr. Patel at your next visit.",),
    ),
    demo_visit(
        "appt-03", "2026-03-24T11:00", 35, "Treatment plan review",
        "We reviewed the objectives, the expected timeline, and how the braces visits will work. You approved the plan.",
        procedures=("Diagnostic records review", "Treatment plan and consent review"),
        notes="Diagnostic records reviewed. Fixed metal brackets selected; consent reviewed and plan approved. Completion estimate remains provisional.",
        aftercare=("Read the braces care handout and bring any remaining questions to the placement visit.",),
    ),
    demo_visit(
        "appt-04", "2026-04-02T10:00", 75, "Metal braces placement",
        "We placed the metal brackets and starter wires, then walked through how to care for your braces.",
        procedures=("Upper and lower bracket placement", "Starter archwire placement", "Braces care demonstration"),
        notes="Upper and lower metal brackets bonded. Initial archwires seated and checked for comfort. Oral hygiene and appliance care reviewed.",
        aftercare=("Use the printed care plan reviewed at placement.", "Call the practice if a bracket comes loose or a wire irritates your cheek."),
    ),
    demo_visit(
        "appt-05", "2026-05-14T10:30", 30, "First archwire adjustment",
        "We checked how your braces were fitting, adjusted the wires, and photographed early alignment changes.",
        procedures=("Bracket check", "Archwire adjustment", "Progress photographs"),
        notes="Anterior alignment improving. Brackets checked and archwires adjusted. Progress photographs obtained.",
        aftercare=("Review the adjustment care sheet and contact the team if discomfort persists.",),
    ),
    demo_visit(
        "appt-06", "2026-07-02T09:00", 30, "Routine adjustment",
        "We checked early alignment and adjusted the braces to continue leveling your teeth.",
        procedures=("Alignment check", "Archwire adjustment", "Bracket and tie review"),
        notes="Initial alignment checkpoint complete. Archwires adjusted and ties checked. Proceed with leveling and archwire progression.",
        aftercare=("Continue the brushing routine reviewed at placement and note any loose hardware.",),
    ),
    demo_visit(
        "appt-07", "2026-08-20T10:00", 35, "Archwire progression",
        "We fitted the next planned wires and captured photos of your mid-treatment alignment.",
        procedures=("Archwire change", "Bracket check", "Progress photographs"),
        notes="Archwires changed to the next planned sequence. Brackets checked and progress photographs obtained. Reassess leveling before bite correction.",
        aftercare=("Follow the adjustment instructions discussed at the visit and bring fit questions to the next review.",),
    ),
    demo_visit(
        "appt-08", "2026-10-20T11:15", 35, "Alignment evaluation",
        "We checked the position of your teeth and discussed the upcoming bite correction phase.",
        procedures=("Tooth alignment review", "Archwire position check", "Bite assessment"),
        notes="Leveling and archwire progression checkpoint complete. Occlusion assessed. Reevaluate bite before starting elastics.",
        aftercare=("Continue your current braces care routine until the next evaluation.",),
    ),
    demo_visit(
        "appt-09", "2026-12-01T10:30", 40, "Bite evaluation and elastics introduction",
        "We checked how your teeth come together, took progress photos, and showed you the elastic pattern for your plan.",
        procedures=("Bite evaluation", "Current-stage photographs", "Elastic placement demonstration"),
        notes="Occlusion evaluated and progress photographs obtained. Class II elastics introduced; Jordan demonstrated the prescribed placement. Review at the next adjustment.",
        aftercare=("Use the elastic pattern and wear schedule provided by Dr. Patel.", "Contact the practice if you run out of elastics or are unsure where to attach them."),
    ),
    demo_visit(
        "appt-10", "2027-01-12T10:30", 35, "Adjustment and elastics evaluation",
        "Dr. Patel will review how your elastics are fitting into your routine, compare your bite with the December records, and decide whether a wire adjustment or elastic change is needed.",
        status=models.AppointmentStatus.SCHEDULED,
        preparation=("Bring your current elastic packet and placement guide.", "Write down any problems with fit, wear, or comfort to review with Dr. Patel."),
    ),
)
visits_by_id = {item.id: item for item in appointments}


def recommended_window(on: date, reason: str, *, days_before: int = 7, days_after: int = 7) -> models.SchedulingWindow:
    return models.SchedulingWindow(
        recommended_on=on, earliest_on=on - timedelta(days=days_before),
        latest_on=on + timedelta(days=days_after), reason=reason,
    )


# The receptionist has already booked the next visit in the synthetic calendar.
scheduling_recommendations = (
    (
        visits_by_id["appt-10"], "milestone-bite",
        recommended_window(date(2027, 1, 12), "Dr. Patel recommended a January check of your bite and elastic routine after the December visit."),
    ),
)

# Other provider commitments on the fictional practice calendar.
provider_busy = {
    orthodontist.id: (
        (local_time("2027-01-06T09:00"), local_time("2027-01-06T13:00")),
        (local_time("2027-01-11T13:00"), local_time("2027-01-11T16:00")),
        (local_time("2027-01-18T09:00"), local_time("2027-01-18T17:00")),
        (local_time("2027-02-16T09:00"), local_time("2027-02-16T12:00")),
    ),
}



def demo_milestone(
    id: str, title: str, description: str, instruction: str, status: models.MilestoneStatus, *,
    visit: str | None = None, related: tuple[str, ...] = (), target: date | None = None,
) -> models.TreatmentMilestone:
    visit_date = visits_by_id[visit].starts_at.date() if visit else None
    return models.TreatmentMilestone(
        id=id, treatment_plan_id=treatment.id, appointment_id=visit,
        title=title, description=description, status=status, estimated_on=target,
        started_on=visit_date if status == models.MilestoneStatus.ACTIVE else None,
        completed_on=visit_date if status == models.MilestoneStatus.COMPLETED else None,
        related_appointment_ids=list(related), patient_instructions=[instruction],
    )


completed = models.MilestoneStatus.COMPLETED
upcoming = models.MilestoneStatus.UPCOMING
milestones = (
    demo_milestone(
        "milestone-consultation", "Initial consultation",
        "Discuss your goals and see whether fixed braces fit your needs.",
        "Bring questions about crowding and your bite.", completed, visit="appt-01",
    ),
    demo_milestone(
        "milestone-records", "X-rays and digital impressions",
        "Capture a picture of your teeth, roots, and bite for the orthodontic plan.",
        "Ask the care team to walk you through the shared records.", completed, visit="appt-02",
    ),
    demo_milestone(
        "milestone-approval", "Treatment plan approval",
        "Review the goals, expected timeline, and consent before treatment.",
        "Review the plan and discuss any questions before placement.", completed, visit="appt-03",
    ),
    demo_milestone(
        "milestone-placement", "Metal braces placement",
        "Fit the brackets and initial wires and demonstrate daily braces care.",
        "Follow the care handout given at placement.", completed, visit="appt-04",
    ),
    demo_milestone(
        "milestone-alignment", "Initial alignment",
        "Begin guiding crowded teeth into a more even position.",
        "Report any loose brackets to the practice.", completed, visit="appt-06", related=("appt-05",),
    ),
    demo_milestone(
        "milestone-leveling", "Leveling and archwire progression",
        "Progress through the planned wires and check that the teeth are leveling.",
        "Discuss wire comfort and questions at each adjustment.", completed, visit="appt-08", related=("appt-07",),
    ),
    demo_milestone(
        "milestone-bite", "Bite correction and elastics",
        "Review how the teeth come together and follow the elastic plan.",
        "Follow Dr. Patel’s individual placement and wear instructions.", models.MilestoneStatus.ACTIVE,
        visit="appt-09", related=("appt-10",), target=date(2027, 6, 15),
    ),
    demo_milestone(
        "milestone-refinement", "Finishing and refinement",
        "Review small alignment and bite details once the bite correction checkpoint is reached.",
        "Bring questions about remaining alignment concerns to the finishing review.", upcoming, target=date(2027, 8, 17),
    ),
    demo_milestone(
        "milestone-removal", "Braces removal",
        "Remove brackets once the orthodontist confirms that treatment goals are met.",
        "Wait for the practice to confirm the removal visit.", upcoming, target=date(2027, 10, 19),
    ),
    demo_milestone(
        "milestone-retainer", "Retainer fitting",
        "Fit the retainers and review how they will support your result.",
        "Review the individualized wear and care instructions at the fitting.", upcoming,
        target=treatment.estimated_completion_on,
    ),
)


def demo_photo_session(id: str, title: str, visit: str, milestone: str) -> models.PhotoSession:
    return models.PhotoSession(
        id=id, patient_id=patient.id, treatment_plan_id=treatment.id,
        appointment_id=visit, milestone_id=milestone,
        captured_on=visits_by_id[visit].starts_at.date(), title=title,
        photos=[
            models.ProgressPhoto(
                id=f"{id}-{view.value}", view=view,
                alt_text=f"{title}, {view.value.replace('_', ' ')} view of a fictional dental model",
                image_url=f"/demo/photos/{id}-{view.value}.webp",
            )
            for view in models.PhotoView
        ],
    )


photo_sessions = (
    demo_photo_session("photos-consultation", "Initial consultation before braces", "appt-01", "milestone-consultation"),
    demo_photo_session("photos-placement", "Initial braces placement", "appt-04", "milestone-placement"),
    demo_photo_session("photos-early", "Early alignment progress", "appt-05", "milestone-alignment"),
    demo_photo_session("photos-mid", "Mid-treatment alignment progress", "appt-07", "milestone-leveling"),
    demo_photo_session("photos-bite", "Current bite correction stage", "appt-09", "milestone-bite"),
)

charges = tuple(
    models.TreatmentCharge(treatment_plan_id=treatment.id, description=description, amount_cents=amount)
    for description, amount in (
        ("Diagnostic records and planning", 50_000),
        ("Fixed braces and adjustment visits", 500_000),
        ("Removal, retainers, and fitting", 50_000),
    )
)
estimated_insurance_coverage_cents = 200_000
insurance_plan_name = "Example Dental PPO (fictional)"
down_payment_cents = 100_000
installment_cents = 30_000
next_payment = models.ScheduledPayment(
    due_on=date(2027, 1, 3), amount_cents=installment_cents, treatment_plan_id=treatment.id,
)


def demo_payment(id: str, when: date, description: str, amount: int) -> models.Payment:
    return models.Payment(
        id=id, patient_id=patient.id, treatment_plan_id=treatment.id, posted_on=when,
        payer=models.Payer.PATIENT, description=description, amount_cents=amount,
    )


payments = (
    demo_payment("payment-down", date(2026, 3, 24), "Initial down payment", down_payment_cents),
    *(demo_payment(
        f"payment-{month:02}", date(2026, month, 3), "Monthly installment", installment_cents,
    ) for month in range(4, 12)),
    demo_payment("payment-partial", date(2026, 12, 3), "December partial installment", 15_000),
)


def demo_document(
    id: str, title: str, kind: models.DocumentType, published_on: date, content: str, *,
    appointment_id: str | None = None, payment_id: str | None = None, preview_image_url: str | None = None,
) -> models.Document:
    return models.Document(
        id=id, title=title, kind=kind, published_on=published_on,
        patient_id=patient.id, practice_id=practice.id, provider_id=orthodontist.id,
        treatment_plan_id=treatment.id, appointment_id=appointment_id, payment_id=payment_id,
        media_type="image/webp" if preview_image_url else "text/plain",
        download_url=f"/api/patient/documents/{id}/file", preview_image_url=preview_image_url,
        preview_text=f"DEMONSTRATION ONLY — Fictional patient record\n\n{title}\n{practice.name}\n\n{content}",
    )


documents = (
    demo_document(
        "doc-plan", "Orthodontic treatment plan", models.DocumentType.TREATMENT_PLAN, date(2026, 3, 24),
        f"{treatment.description}\n\nObjectives\n" + "\n".join(treatment.objectives),
        appointment_id="appt-03",
    ),
    demo_document(
        "doc-panorama", "Initial panoramic X-ray", models.DocumentType.DIAGNOSTIC_IMAGE, date(2026, 3, 17),
        "Illustrative panoramic placeholder. No radiograph or medical image from a real patient was used.",
        appointment_id="appt-02", preview_image_url="/demo/photos/panoramic-placeholder.webp",
    ),
    demo_document(
        "doc-consent", "Braces treatment consent form", models.DocumentType.CONSENT, date(2026, 3, 24),
        "Fictional record of a discussion of treatment goals, alternatives, expected visits, and consent. No signature or authorization.",
        appointment_id="appt-03",
    ),
    demo_document(
        "doc-aftercare", "Braces care instructions", models.DocumentType.CARE_INSTRUCTIONS,
        date(2026, 4, 2), "\n".join(visits_by_id["appt-04"].aftercare), appointment_id="appt-04",
    ),
    demo_document(
        "doc-elastics", "Orthodontic elastics instructions", models.DocumentType.CARE_INSTRUCTIONS,
        date(2026, 12, 1), "\n".join(visits_by_id["appt-09"].aftercare)
        + "\nThe patient-specific elastic pattern was reviewed at the visit and is omitted from this example.",
        appointment_id="appt-09",
    ),
    demo_document(
        "doc-insurance", "Insurance benefits summary", models.DocumentType.INSURANCE_ESTIMATE, date(2026, 3, 24),
        f"{insurance_plan_name}\nEstimated insurer contribution: ${estimated_insurance_coverage_cents / 100:,.2f}. "
        "Actual insurer payments are recorded separately when received.",
        appointment_id="appt-03",
    ),
    demo_document(
        "doc-agreement", "Payment agreement", models.DocumentType.PAYMENT_AGREEMENT, date(2026, 3, 24),
        f"Initial down payment: ${down_payment_cents / 100:,.2f}. "
        f"Monthly installment: ${installment_cents / 100:,.2f}. "
        "The final installment is adjusted to the remaining patient responsibility.",
        appointment_id="appt-03",
    ),
    *(demo_document(
        f"doc-receipt-{payment.id}", f"{payment.description} receipt", models.DocumentType.RECEIPT,
        payment.posted_on, f"Patient payment received: ${payment.amount_cents / 100:,.2f}.",
        appointment_id="appt-03" if payment.id == "payment-down" else None, payment_id=payment.id,
    ) for payment in payments),
)

activity = (
    models.Activity(
        id="activity-bite", patient_id=patient.id, occurred_at=local_time("2026-12-01T11:10"),
        kind=models.ActivityType.APPOINTMENT, title="Bite evaluation completed",
        appointment_id="appt-09", treatment_plan_id=treatment.id,
    ),
    models.Activity(
        id="activity-elastics", patient_id=patient.id, occurred_at=local_time("2026-12-01T12:00"),
        kind=models.ActivityType.TREATMENT, title="Bite correction and elastics started",
        treatment_plan_id=treatment.id,
    ),
    models.Activity(
        id="activity-photos", patient_id=patient.id, occurred_at=local_time("2026-12-02T09:00"),
        kind=models.ActivityType.GALLERY, title="Bite correction photos added",
        photo_session_id="photos-bite", treatment_plan_id=treatment.id,
    ),
    models.Activity(
        id="activity-instructions", patient_id=patient.id, occurred_at=local_time("2026-12-02T09:15"),
        kind=models.ActivityType.DOCUMENT, title="Elastics instructions shared",
        document_id="doc-elastics", treatment_plan_id=treatment.id,
    ),
)
