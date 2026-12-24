# Mathrix registration

## Run the local demo

Use two PowerShell terminals starting in the repository root. Use only fictional student data. Demo mode exposes the sign-in code in the browser, runs on one process, keeps records in memory, and loses them on restart. Never deploy demo mode publicly.

**Terminal 1 — API**

```powershell
Set-Location backend
# Create the environment if needed with python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:REGISTRATION_MODE = "demo"
$env:ADMIN_SECRET = "local-demo-only"
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — website**

```powershell
Set-Location frontend
npm.cmd ci
$env:VITE_API_URL = "http://127.0.0.1:8000"
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

The bulk form submits directly to `POST /register/bulk`. Fees are informational.
For MID-based enrollment, the team leader calls `POST /api/enrollments/{eid}/confirm` once all members accept.

`REGISTRATION_MODE` defaults to `disabled` for the MID API. The `test` and `live` modes require MongoDB with transaction support, `MONGO_URI`, `SMTP_HOST`, `SMTP_FROM` and `ADMIN_SECRET`.

Run `./venv/Scripts/python.exe -m unittest test_registration` from the backend directory to test registration in memory.
