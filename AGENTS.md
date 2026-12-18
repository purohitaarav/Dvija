# Dwija development guide

Dwija helps patients understand, track, and manage their dental and orthodontic treatment. The current prototype consists of a landing page and an API health check. See [README.md](README.md) for local setup and validation.

## Technology stack

- `frontend/` uses the Next.js App Router, React, TypeScript, Tailwind CSS, and shadcn/ui-style components in `components/ui/`. ESLint uses Next.js's flat config.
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
