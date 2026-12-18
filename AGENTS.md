# Dvija development guide

Dvija helps patients understand, track, and manage their dental and orthodontic treatment. The current prototype includes a landing page, an API health check, and an API-backed patient portal with synthetic records and demonstration scheduling. See [README.md](README.md) for local setup and validation.

## Core product principle

Dvija transforms minimal clinical input into personalized, comprehensive patient education through AI, without increasing the administrative burden on dental practices.

Keep brief provider notes intact. Label simulated AI explanations separately, link patient-record claims to the supporting records, and distinguish general education from chart facts. When details are missing or require clinical judgment, direct the patient to their practice. The demo uses deterministic browser-side responses and synthetic records.

## Technology stack

- `frontend/` uses the Next.js App Router, React, TypeScript, Tailwind CSS, Lucide React, next-themes, and shadcn/ui-style components in `components/ui/`. ESLint uses Next.js's flat config.
- `backend/` uses Python, FastAPI, Pydantic and Uvicorn. Keep the OpenAPI response schema aligned with the data the route actually returns.
- Planned persistence uses Supabase PostgreSQL and SQLAlchemy. Introduce Alembic when the first database models are added. Supabase Auth and Storage are later work.

## Development conventions

- Keep the frontend and backend independently runnable. Use the existing checkout for normal development.
- Keep browser-only behavior in small client components. Prefer existing UI components and keep route handlers straightforward.
- Commit the npm lockfile and use `npm ci` for reproducible installs. Install Python dependencies inside the backend virtual environment.
- Keep settings in environment variables and document safe defaults in the corresponding `.env.example`. Browser variables prefixed with `NEXT_PUBLIC_` are public. Keep API CORS restricted to configured frontend origins.
- Never commit credentials, local environment files or real patient information. Use synthetic data exclusively in fixtures, screenshots and demos.
- Keep the current foundation free of required database connections, authentication, external services and deployment infrastructure.
- Run focused checks for the change. For connectivity changes, verify the API response and the status rendered by the frontend.

## Patient portal design conventions

- Use Geist for interface text. Render the lowercase wordmark through the shared `Logo` component and its dedicated `logo` color token.
- Use the semantic Tailwind colors in `frontend/app/globals.css`. Keep backgrounds and cards neutral, use teal for primary actions, active navigation and treatment progress, and use blue for links and secondary actions. Use foreground tokens with verified contrast for text and focus rings.
- Keep reusable primitives in `frontend/components/ui/` and portal composition in `frontend/components/portal/`. Use Lucide outline icons with labels for icon-only controls, visible keyboard focus, and touch targets at least 44 pixels tall.
- Use the shared portal layout and page headers for routes under `/patient`. Sync active navigation with the route. Use the desktop sidebar, mobile bottom bar, and mobile More dialog for navigation.
- Apply light, dark, and system appearance through the root next-themes provider. Keep System as the default and expose the selector in the patient profile menu. Check both themes and a narrow viewport when changing shared UI.
- Use synthetic data for previews. The practice books the initial appointment. Patients can reschedule an existing booking in the synthetic practice calendar. Payments and account changes remain read-only. Label local notification controls and fictional media clearly.

## Patient API conventions

- Put Pydantic response models in `backend/app/patient_models.py`, the fictional snapshot in `demo_data.py`, and lookups and derived summaries in `patient_data.py`. Keep FastAPI handlers in `patient_routes.py` focused on HTTP behavior.
- Derive dashboard data, milestone counts, and balances from the shared records. Give related records stable IDs. Represent financial amounts as integer cents with a currency code, and distinguish estimates from posted payments and confirmed dates.
- Use synthetic data exclusively. Booking writes must validate the configured demo origin and server-selected patient, enforce the original recommendation window, and recheck the appointment revision and slot under a single store lock. Mirror its responses in `frontend/lib/patient-api-types.ts` and use the shared client configured by `NEXT_PUBLIC_API_URL`.
