import os
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .patient_routes import router as patient_router

load_dotenv()

frontend_origins = os.getenv(
    "FRONTEND_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
)

app = FastAPI(title="Dvija API")
app.state.frontend_origins = {origin.strip() for origin in frontend_origins.split(",") if origin.strip()}
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(app.state.frontend_origins),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(patient_router)
app.mount("/demo/photos", StaticFiles(directory=Path(__file__).parent / "demo_photos"), name="demo-photos")


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


@app.get("/health")
def health() -> HealthResponse:
    return HealthResponse()
