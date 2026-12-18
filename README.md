# Dwija

Dwija is a prototype for helping patients understand, track, and manage their dental and orthodontic treatment journey. The landing page displays the current connection to the FastAPI backend.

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

Open [the Dwija landing page](http://localhost:3000). The status should read **Connected**. Use **Check again** after starting or restarting the API. You can also check the API directly with `curl http://127.0.0.1:8002/health`, which returns `{"status":"ok"}`.

Copy each example file on first setup. `NEXT_PUBLIC_API_URL` is a public URL used by the browser. `FRONTEND_ORIGINS` is a comma-separated list of exact origins allowed by the API. If you change the frontend port, update the origin list. If you change the API port, update the public URL. Restart the affected service after editing its environment file.

The app starts without Supabase credentials. Use only synthetic data in local development and demos.

## Checks

From `frontend/`, run `npm run lint` and `npm run build`. With both apps running, confirm that the landing page shows **Connected**. Stopping the API and selecting **Check again** should show **Unavailable**.
