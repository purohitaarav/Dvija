from pathlib import Path

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse, PlainTextResponse

from . import demo_data as demo
from . import patient_data as data
from . import patient_models as models
from .scheduling import SchedulingError, board

router = APIRouter(prefix="/api/patient", tags=["Patient preview"])


@router.get("/profile")
def read_profile() -> models.PatientProfile:
    return data.get_profile()


@router.get("/dashboard")
def read_dashboard() -> models.PatientDashboard:
    return data.get_dashboard()


@router.get("/appointments")
def read_appointments() -> models.AppointmentHistory:
    return data.get_appointments()


@router.get(
    "/appointments/{id}",
    responses={404: {"description": "Appointment not found", "model": models.NotFoundResponse}},
)
def read_appointment(id: str) -> models.AppointmentDetail:
    appointment = data.get_appointment_detail(id)
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.get("/scheduling/{appointment_id}")
def appointment_availability(appointment_id: str) -> models.AppointmentAvailability:
    try:
        return board.availability(appointment_id, demo.patient.id)
    except SchedulingError as error:
        raise HTTPException(status_code=error.status, detail=str(error)) from error


@router.post("/scheduling/{appointment_id}")
def book_appointment(
    appointment_id: str, booking: models.BookingRequest, request: Request,
) -> models.BookingConfirmation:
    # The only actor in this demo is the server-selected synthetic patient.
    if request.headers.get("origin") not in request.app.state.frontend_origins:
        raise HTTPException(status_code=403, detail="Booking is only available from the configured demo portal.")
    try:
        return board.book(appointment_id, demo.patient.id, booking)
    except SchedulingError as error:
        raise HTTPException(status_code=error.status, detail=str(error)) from error


@router.get("/treatments")
def read_treatments() -> list[models.TreatmentDetail]:
    return data.get_treatment_details()


@router.get(
    "/treatments/{id}",
    responses={404: {"description": "Treatment plan not found", "model": models.NotFoundResponse}},
)
def read_treatment(id: str) -> models.TreatmentDetail:
    treatment = data.get_treatment(id)
    if treatment is None:
        raise HTTPException(status_code=404, detail="Treatment plan not found")
    return treatment


@router.get("/gallery")
def read_gallery() -> list[models.PhotoSession]:
    return data.get_gallery()


@router.get("/finances")
def read_finances() -> models.FinancialSummary:
    return data.get_finances()


@router.get("/documents")
def read_documents() -> list[models.Document]:
    return data.get_documents()


@router.get(
    "/documents/{id}/file",
    response_class=Response,
    responses={
        200: {"content": {"text/plain": {}, "image/webp": {}}, "description": "Demo document file"},
        404: {"description": "File not found", "model": models.NotFoundResponse},
    },
)
def download_document(id: str) -> Response:
    document = data.get_document(id)
    if document is None or document.download_url is None:
        raise HTTPException(status_code=404, detail="File not found")
    if document.preview_image_url:
        filename = Path(document.preview_image_url).name
        path = Path(__file__).parent / "demo_photos" / filename
        if not path.is_file():
            raise HTTPException(status_code=404, detail="File not found")
        return FileResponse(path, media_type=document.media_type, filename=filename)
    if document.preview_text is None:
        raise HTTPException(status_code=404, detail="File not found")
    return PlainTextResponse(
        document.preview_text,
        headers={"Content-Disposition": f'attachment; filename="{document.id}.txt"'},
    )
