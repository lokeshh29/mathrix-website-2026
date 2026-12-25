import base64
import datetime
import io
import os
from urllib.parse import quote, urlencode

import qrcode
import uuid
from contextlib import asynccontextmanager

import json
import re
from pymongo.errors import DuplicateKeyError, PyMongoError

from dotenv import load_dotenv
from typing import Optional
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel

load_dotenv()
from fastapi.middleware.cors import CORSMiddleware
import accounts
import enrollments
from accounts import demo, admin
from utils.db_service import MongoDBService
from utils import local_store

local = accounts.mode == "disabled" and os.getenv("LOCAL_SQLITE") == "true"


@asynccontextmanager
async def lifespan(app):
    accounts.setup()
    yield


app = FastAPI(title="Mathrix API", lifespan=lifespan)
if accounts.mode != "disabled":
    for module in (accounts, enrollments):
        app.include_router(module.router)
else:
    @app.api_route("/api/{path:path}", methods=["GET", "POST", "PUT"])
    def disabled(path: str):
        return JSONResponse({"detail": "Registration is not open yet."}, status_code=503)


@app.get("/")
def read_root():
    return {"message": "Mathrix API is running"}


# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "https://mathrix-website-2026.onrender.com",
        "https://www.mathrix.co.in",
        "https://mathrix.co.in"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/uploads/{filename}", dependencies=[Depends(admin)])
def legacy_screenshot(filename: str):
    image = None if demo or local else MongoDBService().get_file(filename)
    if not image:
        raise HTTPException(404, "Screenshot unavailable")
    return StreamingResponse(image, media_type="application/octet-stream",
                             headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})

def registration_groups():
    database = accounts.db if accounts.mode in ("demo", "test") else MongoDBService().db
    return database.registration_groups


@app.get("/registrations")
def get_all_registrations(authorized=Depends(admin)):
    registrations = [] if local or accounts.mode in ("demo", "test") else MongoDBService().get_all_registrations()
    try:
        groups = local_store.groups() if local else list(registration_groups().find({}, {"_id": 0}))
    except PyMongoError as e:
        raise HTTPException(503, f"Database connection error: {e}")
    for group in groups:
        group.pop("_id", None)
        people = group.pop("attendees", None) or []
        for person in people:
            if isinstance(person, dict):
                registrations.append({**group, **person})
    registrations.sort(key=lambda x: str(x.get("timestamp") or ""), reverse=True)
    return json.loads(json.dumps({"registrations": registrations}, default=str))


@app.put("/registration-groups/{group_id}/verify", dependencies=[Depends(admin)])
def verify_payment(group_id: str):
    verified_at = datetime.datetime.now().isoformat()
    matched = local_store.update_group(group_id, verified_at=verified_at) if local else registration_groups().update_one(
        {"groupId": group_id, "paymentStatus": "pending"},
        {"$set": {"paymentStatus": "verified", "verifiedAt": verified_at}},
    ).matched_count
    if not matched:
        raise HTTPException(409, "No pending registration found.")
    return {"paymentStatus": "verified"}


@app.delete("/registration-groups/{group_id}/{mid}", dependencies=[Depends(admin)])
def remove_attendee(group_id: str, mid: str):
    removed = local_store.update_group(group_id, remove_mid=mid) if local else registration_groups().update_one(
        {"groupId": group_id, "attendees.mathrixId": mid},
        {"$pull": {"attendees": {"mathrixId": mid}}},
    ).modified_count
    if not removed:
        raise HTTPException(404, "Registration not found.")
    return {"status": "success"}


@app.delete("/registrations/{transactionId}")
async def delete_registration(transactionId: str, authorized=Depends(admin)):
    if demo or local:
        raise HTTPException(404, "No legacy records available")
    db = MongoDBService()
    if db.delete_registration(transactionId):
        return {"status": "success", "message": "Registration deleted"}
    else:
        raise HTTPException(status_code=404, detail="Registration not found or failed to delete")

class ContactMessage(BaseModel):
    name: str
    email: str
    message: str

@app.post("/send-email")
async def save_contact_message(payload: ContactMessage):
    if not payload.name.strip() or not payload.email.strip() or not payload.message.strip():
        raise HTTPException(status_code=400, detail="Name, email, and message are required")

    msg_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": payload.email.strip(),
        "message": payload.message.strip(),
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "edition": "2027"
    }
    if local:
        local_store.save_message(msg_doc)
        return {"status": "success", "message": "Message saved successfully"}
    if demo:
        accounts.db.messages.insert_one(msg_doc)
        return {"status": "success", "message": "Demo message saved"}
    db = MongoDBService()
    if db.save_message(msg_doc):
        return {"status": "success", "message": "Message saved successfully"}
    raise HTTPException(status_code=500, detail="Failed to save message")

@app.get("/messages")
async def get_all_messages(authorized=Depends(admin)):
    if local:
        return {"messages": local_store.messages()}
    if demo:
        return {"messages": list(accounts.db.messages.find({}, {"_id": 0}))}
    db = MongoDBService()
    return {"messages": db.get_all_messages()}

@app.delete("/messages/{messageId}")
async def delete_message(messageId: str, authorized=Depends(admin)):
    if local:
        if local_store.delete_message(messageId):
            return {"status": "success"}
        raise HTTPException(404, "Message not found")
    if demo:
        accounts.db.messages.delete_one({"id": messageId})
        return {"status": "success"}
    db = MongoDBService()
    if db.delete_message(messageId):
        return {"status": "success", "message": "Message deleted"}
    raise HTTPException(status_code=404, detail="Message not found")

@app.get("/events/availability")
async def get_event_availability(college: str = "other"):
    return {}


EVENT_LIMITS = {
    "Brain to Byte": 2,
    "Math Wizz": 3,
    "Crime Mystery": 3,
    "Potpourri": 3,
    "Math Treasure Hunt": 3,
    "Magic Matix": 2,
    "Fractal Factory": 3,
}

TIME_SLOTS = {
    "10:30 – 11:30": {"Brain to Byte", "Math Wizz", "Crime Mystery"},
    "11:45 – 12:45": {"SQL – Query Quest", "Potpourri", "Math Treasure Hunt", "Magic Matix"},
    "2:00 – 3:00": {"Fractal Factory", "War of Wits (Shipwreck)"},
}


def _validate_bulk(attendees_list: list) -> None:
    if not attendees_list:
        raise HTTPException(status_code=400, detail="At least one attendee is required.")

    event_counts = {}

    for idx, attendee in enumerate(attendees_list):
        events = attendee.get("events", []) or []
        workshops = attendee.get("workshops", []) or []
        if not events and not workshops:
            raise HTTPException(status_code=400, detail=f"Attendee #{idx + 1} must select at least one event or workshop.")
        if len(events) > 3:
            raise HTTPException(status_code=400, detail=f"Attendee #{idx + 1} can select at most 3 events.")

        selected = set(events)
        for slot_label, slot_events in TIME_SLOTS.items():
            clashing = selected.intersection(slot_events)
            if len(clashing) > 1:
                raise HTTPException(
                    status_code=400,
                    detail=f"Attendee #{idx + 1}: Time clash in {slot_label} slot ({', '.join(sorted(clashing))}).",
                )

        for ev in events:
            event_counts[ev] = event_counts.get(ev, 0) + 1

    for event_name, limit in EVENT_LIMITS.items():
        if event_counts.get(event_name, 0) > limit:
            raise HTTPException(
                status_code=400,
                detail=f"Event '{event_name}' allows maximum {limit} participants per team. You selected {event_counts.get(event_name, 0)}.",
            )

def prepare_registration(registrations: str, college_type: str):
    try:
        people = json.loads(registrations)
    except ValueError:
        raise HTTPException(400, "Invalid registration data.")
    if not isinstance(people, list) or not 1 <= len(people) <= 3:
        raise HTTPException(400, "Register one to three attendees.")
    if college_type not in ("ceg", "other"):
        raise HTTPException(400, "Invalid college category.")
    fields = ("fullName", "email", "phone", "college", "course", "specialization", "year")
    if college_type == "other":
        fields += ("foodPreference",)
    attendees = []
    total = 0
    for person in people:
        if not isinstance(person, dict):
            raise HTTPException(400, "Invalid attendee details.")
        attendee = {field: str(person.get(field) or "").strip() for field in fields}
        if not all(attendee.values()):
            raise HTTPException(400, "Complete all attendee details.")
        for key in ("events", "workshops"):
            choices = person.get(key, [])
            if not isinstance(choices, list) or not all(isinstance(item, str) for item in choices):
                raise HTTPException(400, "Invalid event selection.")
            attendee[key] = choices
        if attendee["events"]:
            total += 50 if college_type == "ceg" else 150
        if attendee["workshops"]:
            total += 100
        if college_type == "ceg" and attendee["college"] != "CEG, Anna University":
            raise HTTPException(400, "Check the selected college category.")
        attendees.append(attendee)
    _validate_bulk(attendees)
    return attendees, total


# Payee and merchant category from the organizers' existing SBI QR.
UPI_ID = "10496975761@sbi"
PAYEE = "MATHEMATICS COLLOQUIUM"


def payment_request(total: int):
    params = {
        "pa": UPI_ID, "pn": PAYEE, "cu": "INR",
        "am": f"{total}.00", "tn": "Mathrix 2027",
    }
    uri = "upi://pay?" + urlencode(params, quote_via=quote)
    buffer = io.BytesIO()
    qrcode.make(uri).save(buffer, format="PNG")
    return {
        "upiId": UPI_ID, "payee": PAYEE, "uri": uri,
        "qr": "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii"),
    }


@app.post("/register/bulk/quote")
def registration_quote(registrations: str = Form(...), collegeType: str = Form("other")):
    _, total = prepare_registration(registrations, collegeType)
    if accounts.mode in ("demo", "test"):
        return {"amountDue": total, "demo": True}
    if accounts.get_admin_secret() in ("", "local-demo-only"):
        raise HTTPException(503, "Payment review is not configured. Please contact the organizers.")
    # Don't invite people to pay while the registration database is offline.
    if local:
        local_store.check_ready()
    else:
        registration_groups().database.command("ping")
    return {"amountDue": total, **payment_request(total)}


@app.post("/register/bulk")
async def register_bulk(
    request: Request,
    registrations: str = Form(...),
    transactionId: str = Form(""),
    collegeType: str = Form("other"),
    screenshot: Optional[UploadFile] = File(None),
):
    reference = transactionId.strip()
    if not re.fullmatch(r"[0-9]{12}", reference):
        raise HTTPException(400, "Enter a 12-digit UPI Reference Number.")
    attendees, total = prepare_registration(registrations, collegeType)
    for attendee in attendees:
        attendee["mathrixId"] = uuid.uuid4().hex[:12].upper()

    screenshot_url = ""
    is_live_db = not local and accounts.mode not in ("demo", "test")
    if is_live_db and not screenshot:
        raise HTTPException(400, "Please upload a screenshot of your payment.")
    if screenshot and is_live_db:
        ext = (screenshot.filename or "png").split(".")[-1]
        filename = f"{reference}_{uuid.uuid4().hex[:8]}.{ext}"
        file_content = await screenshot.read()
        if not MongoDBService().save_file(file_content, filename, screenshot.content_type or "image/png"):
            raise HTTPException(500, "Failed to save payment screenshot.")
        base_url = str(request.base_url).rstrip("/")
        screenshot_url = f"{base_url}/uploads/{filename}"

    # One atomic document per payment keeps teammates together and prevents
    # concurrent submissions from reusing the same transaction reference.
    group = {
        "_id": reference,
        "transactionId": reference,
        "paymentStatus": "pending",
        "amountDue": total,
        "collegeType": collegeType,
        "groupId": uuid.uuid4().hex,
        "screenshotUrl": screenshot_url,
        "timestamp": datetime.datetime.now().isoformat(),
        "isBulk": True,
        "edition": "2027",
        "attendees": attendees,
    }
    try:
        if local:
            local_store.save_group(group)
        else:
            registration_groups().insert_one(group)
    except DuplicateKeyError:
        raise HTTPException(409, "UPI Reference Number already submitted. Do not pay again. Contact the organizers with your receipt.")
    return {"status": "pending", "transactionId": reference, "amountDue": total,
            "ids": [person["mathrixId"] for person in attendees]}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
