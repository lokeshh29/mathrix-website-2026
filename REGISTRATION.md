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

Demo and test modes show a sample transaction ID prompt and never request real payment. For real registrations, the bulk API requires a working MongoDB connection and `ADMIN_SECRET` for payment review. The MID API mode is separate. The default disabled MID mode still allows the bulk form when those services are configured.

Before opening registration, confirm the payee in `backend/main.py` and test the generated UPI QR with the receiving bank. Each QR includes the total and a unique request reference. It is a new generic UPI request and does not reuse the bank signature on the old static QR.

Enter the transaction ID from the completed payment in the form. One group document is saved in `registration_groups`, with one Mathrix ID per attendee. In Admin → Registrations, match the transaction ID and group total against the receiving account before choosing **Mark payment verified**. The group total repeats for each teammate, so count it only once per group. This is manual verification. Legacy registrations remain available.

## Student accounts
For MID-based enrollment, the team leader calls `POST /api/enrollments/{eid}/confirm` once all members accept.

`REGISTRATION_MODE` defaults to `disabled` for the MID API. The `test` and `live` modes require MongoDB with transaction support, `MONGO_URI`, `SMTP_HOST`, `SMTP_FROM` and `ADMIN_SECRET`.

Run `./venv/Scripts/python.exe -m unittest test_registration` from the backend directory to test registration in memory.
