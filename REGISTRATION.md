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

The registration page requests a group total from `POST /register/bulk/quote`. CEG students enter up to three symposium events for free. Other attendees pay ₹150 for one to three events. The Agentic AI workshop adds ₹100 per selected attendee. The server calculates the amount again when the form is submitted.

Demo and test modes show a sample 12-digit UPI Reference Number prompt and never request real payment. The bulk form works independently of student accounts. For deployment, use MongoDB and a private `ADMIN_SECRET` for payment review.

For a single local machine, set `REGISTRATION_MODE=disabled` and `LOCAL_SQLITE=true` in `backend/.env`. This disables the MID account API but enables **real UPI QR codes** for the bulk form. Set `ADMIN_SECRET` to a unique value generated with `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Use that value to sign in to Admin. Start the API from `backend` in a fresh terminal with `.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000`.

Local registrations and contact messages stay in `backend/registrations.db` across restarts. Keep the file private and backed up. Switching storage does not migrate records. Leave `LOCAL_SQLITE=false` on hosted deployments.

Before opening registration, confirm the payee in `backend/main.py` and test the generated UPI QR with the receiving bank. Each QR includes the total and a unique request reference. It is a new generic UPI request and does not reuse the bank signature on the old static QR.

Enter the 12-digit UPI Reference Number from the completed payment in the form. One group document is saved in `registration_groups`, with one Mathrix ID per attendee. In Admin → Registrations, match the UPI Reference Number and group total against the receiving account before choosing **Mark payment verified**. The group total repeats for each teammate, so count it only once per group. This is manual verification. Legacy registrations remain available.

## Payment screenshots

Groups with a zero total are confirmed automatically. Each attendee can download their PDF immediately from the confirmation screen or later by MID. If anyone in the group selects a paid workshop, all group acknowledgements wait for payment verification. CEG students must bring their college ID.

Real payments require a JPG, PNG or WebP screenshot up to 5 MB and 16 megapixels. Demo and test modes accept optional screenshots. The backend strips metadata and stores a JPEG with the payment in SQLite or MongoDB. Only authenticated admins can retrieve it. Demo screenshots disappear at restart. Earlier SQLite and demo submissions did not retain screenshots. Use the receiving bank record to verify these.

## Acknowledgements and email

1. Submit a registration and save the 12-character MID for each attendee. Treat each MID as private. Anyone with it can view that attendee’s approved registration and download the PDF.
2. Open **Register → Already registered?** or visit `/register/acknowledgement`. Pending payments show only a status. The server checks approval again for every PDF download and email.
3. For paid groups, in **Admin → Registrations → Review payment**, compare the amount and reference with the bank record. Select **Mark payment verified**, then **Confirm verification** once for the group. Each MID now unlocks an individual acknowledgement. No email is sent during approval.
4. The PDF uses `backend/receipt/acknowledgement.py` for three equal rows on one A4 sheet, each with an Office Copy and Student Copy side by side. Select **Email acknowledgement** once in the verified payment header. Confirm the full recipient list, including teammates hidden by filters. Each attendee receives a separate PDF. The counter tracks SMTP acceptance per MID and survives reloads. Confirmed sends are skipped, including when another admin is reviewing the same group. Explicit failures can be retried. Uncertain deliveries and interrupted sends stay blocked to avoid duplicates. Check the mail provider’s logs for those recipients. Earlier sends made before tracking was added have no recorded history.

Demo mode previews the message without contacting a mail server. For delivery outside demo mode, configure `SMTP_HOST`, `SMTP_PORT` (default 587), and `SMTP_FROM` in `backend/.env`. Set `SMTP_USER` and `SMTP_PASSWORD` if authentication is required. Use a server that supports STARTTLS. Restart the backend after changing settings. If delivery fails, payment stays verified and the admin can retry. Admin access requires an explicit `ADMIN_SECRET`.

## Student accounts
For MID-based enrollment, the team leader calls `POST /api/enrollments/{eid}/confirm` once all members accept.

`REGISTRATION_MODE` defaults to `disabled` for the MID API. The `test` and `live` modes require MongoDB with transaction support, `MONGO_URI`, `SMTP_HOST`, `SMTP_FROM` and `ADMIN_SECRET`.

Run `./venv/Scripts/python.exe -m unittest test_registration` from the backend directory to test registration in memory.
