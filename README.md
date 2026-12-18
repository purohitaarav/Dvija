# Dvija

Dvija is a prototype for helping patients understand, track, and manage their dental and orthodontic treatment journey. The landing page displays the connection to the FastAPI backend and links to a patient portal with seven API-backed sections for care, records, finances, and settings.

## Run locally

Install Node.js 24 LTS with npm and Python 3.12. Run these commands from the repository root in two terminals.

**Terminal 1 — FastAPI**

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -m uvicorn app.main:app --reload --port 8002
```

On Windows PowerShell, use `.\.venv\Scripts\Activate.ps1` to activate the virtual environment. Use `python -m venv .venv` if Python is installed under the `python` command.

**Terminal 2 — Next.js**

```sh
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open [the Dvija landing page](http://localhost:3000). The status should read **Connected**. Use **Check again** after starting or restarting the API. You can also check the API directly with `curl http://127.0.0.1:8002/health`, which returns `{"status":"ok"}`.

Open [the patient portal](http://localhost:3000/patient/dashboard) to explore the preview. Run both services to load the sample patient records. Use the patient profile menu to choose Light, Dark, or System appearance.

Copy each example file on first setup. `NEXT_PUBLIC_API_URL` is a public URL used by the browser. `FRONTEND_ORIGINS` is a comma-separated list of exact origins allowed by the API. If you change the frontend port, update the origin list. If you change the API port, update the public URL. Restart the affected service after editing its environment file.

The app starts without Supabase credentials. The patient API uses a fixed synthetic patient for local development and demos. The only write operation is demonstration rescheduling.

## Patient API

The [interactive API docs](http://127.0.0.1:8002/docs) list the patient routes, scheduling operations, and response schemas. Appointment and treatment detail routes return 404 for unrecognized IDs.

```sh
curl http://127.0.0.1:8002/api/patient/dashboard
curl http://127.0.0.1:8002/api/patient/appointments/appt-09
```

The data depicts a fixed fictional snapshot on December 18, 2026, of Jordan Davis’s metal braces treatment. The receptionist has already booked the next adjustment for January 12 in the demo. Appointment timestamps include an offset and the dashboard displays appointment times in the practice’s time zone. Gallery images are locally served illustrations of fictional dental models. The document center previews and downloads fictional plain-text records and an illustrated panoramic X-ray placeholder.

Money is represented as integer cents in USD. The outstanding balance reflects posted payments. The estimated patient balance also accounts for the remaining estimated insurance contribution. Treatment completion estimates and confirmed completion dates have separate fields. The milestone count tracks completed plan checkpoints.

## Demonstration scheduling

The practice books the initial visit. Patients can move an existing upcoming appointment. The server checks the original care-team window, available provider time, patient and provider overlaps, and the booking revision before replacing an appointment. The default window is seven calendar days either side of the recommendation, inclusive. Each synthetic recommendation can set different bounds.

Bookings and their change history live in the FastAPI process and reset on restart. Run a single API worker for this demo. API writes accept the configured local frontend origins and use the fixed synthetic patient. Deployments with real patient data require authentication and durable, transactional booking storage.

## Ask Dvija

Ask a question inline from the Overview care update or an appointment explanation. The portal header opens a pop-up card for a patient-wide conversation. Appointment explanations use brief provider notes and existing synthetic records. Chat responses are deterministic simulations, and the portal keeps each thread in memory until reload. General definitions draw on the [American Association of Orthodontists glossary](https://aaoinfo.org/resources/glossary-of-orthodontic-terms/) and [general orthodontic treatment guides](https://aaoinfo.org/Treatments/).

## Checks

From `frontend/`, run `npm run lint` and `npm run build`. From `backend/`, activate the virtual environment and run `python -m unittest discover -s tests`.

With both apps running, confirm that the landing page shows **Connected** and the portal displays the sample patient across all sections. Check appointment details, gallery comparison, and document preview and download. If the API stops, the dashboard shows a retry action. Start the API again and choose **Try again** to reload the dashboard.

Appearance preferences persist in the browser. Notification preferences are demonstration controls and reset when you leave Settings.
