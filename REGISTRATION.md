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

## UPI registration

The registration page requests a group total from `POST /register/bulk/quote`. Symposium entry costs ₹50 per CEG student or ₹150 per other attendee for one to three events. The Agentic AI workshop adds ₹100 per selected attendee. The server calculates the amount again when the form is submitted.

Demo and test modes show a sample 12-digit UPI Reference Number prompt and never request real payment. The bulk form works independently of student accounts. For deployment, use MongoDB and a private `ADMIN_SECRET` for payment review.

For a single local machine, set `REGISTRATION_MODE=disabled` and `LOCAL_SQLITE=true` in `backend/.env`. This disables the MID account API but enables **real UPI QR codes** for the bulk form. Set `ADMIN_SECRET` to a unique value generated with `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Use that value to sign in to Admin. Start the API from `backend` in a fresh terminal with `.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000`.

Local registrations and contact messages stay in `backend/registrations.db` across restarts. Keep the file private and backed up. Switching storage does not migrate records. Leave `LOCAL_SQLITE=false` on hosted deployments.

Before opening registration, confirm the payee in `backend/main.py` and test the generated UPI QR with the receiving bank. Each QR includes the total and a unique request reference. It is a new generic UPI request and does not reuse the bank signature on the old static QR.

Enter the 12-digit UPI Reference Number from the completed payment in the form. One group document is saved in `registration_groups`, with one Mathrix ID per attendee. In Admin → Registrations, match the UPI Reference Number and group total against the receiving account before choosing **Mark payment verified**. The group total repeats for each teammate, so count it only once per group. This is manual verification. Legacy registrations remain available.

## Student accounts
For MID-based enrollment, the team leader calls `POST /api/enrollments/{eid}/confirm` once all members accept.

`REGISTRATION_MODE` defaults to `disabled` for the MID API. The `test` and `live` modes require MongoDB with transaction support, `MONGO_URI`, `SMTP_HOST`, `SMTP_FROM` and `ADMIN_SECRET`.

Run `./venv/Scripts/python.exe -m unittest test_registration` from the backend directory to test registration in memory.
