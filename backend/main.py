import asyncio
import datetime
import logging
import uuid
from contextlib import asynccontextmanager

from typing import List, Optional
import json
import random

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Form, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel

load_dotenv()
from fastapi.middleware.cors import CORSMiddleware
import accounts
import enrollments
import payments
from accounts import demo, admin
from utils.db_service import MongoDBService


@asynccontextmanager
async def lifespan(app):
    accounts.setup()
    stop = asyncio.Event()

    async def worker():
        while not stop.is_set():
            try:
                await asyncio.to_thread(payments.recover)
            except Exception:
                logging.exception("Payment recovery unavailable")
            try:
                await asyncio.wait_for(stop.wait(), timeout=15)
            except asyncio.TimeoutError:
                pass

    task = asyncio.create_task(worker()) if accounts.mode != "disabled" else None
    try:
        yield
    finally:
        stop.set()
        if task:
            await task


app = FastAPI(title="Mathrix API", lifespan=lifespan)
if accounts.mode != "disabled":
    for module in (accounts, enrollments, payments):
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
    image = None if demo else MongoDBService().get_file(filename)
    if not image:
        raise HTTPException(404, "Screenshot unavailable")
    return StreamingResponse(image, media_type="application/octet-stream",
                             headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})

@app.get("/registrations")
async def get_all_registrations(authorized=Depends(admin)):

    if demo:
        return {"registrations": []}
    db = MongoDBService()
    registrations = db.get_all_registrations()

    # Sort by timestamp descending
    registrations.sort(key=lambda x: x.get('timestamp', ''), reverse=True)

    return {"registrations": registrations}

@app.delete("/registrations/{transactionId}")
async def delete_registration(transactionId: str, authorized=Depends(admin)):
    if demo:
        raise HTTPException(404, "No legacy records in demo mode")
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
    if demo:
        accounts.db.messages.insert_one(msg_doc)
        return {"status": "success", "message": "Demo message saved"}
    db = MongoDBService()
    if db.save_message(msg_doc):
        return {"status": "success", "message": "Message saved successfully"}
    raise HTTPException(status_code=500, detail="Failed to save message")

@app.get("/messages")
async def get_all_messages(authorized=Depends(admin)):

    if demo:
        return {"messages": list(accounts.db.messages.find({}, {"_id": 0}))}
    db = MongoDBService()
    return {"messages": db.get_all_messages()}

@app.delete("/messages/{messageId}")
async def delete_message(messageId: str, authorized=Depends(admin)):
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
    "Math Quiz": 3,
    "Crime Mystery": 3,
    "Potpourri": 3,
    "Math Treasure Hunt": 3,
    "Magic Matix": 2,
    "Fractal Factory": 3,
}

TIME_SLOTS = {
    "10:30 – 11:30": {"Brain to Byte", "Math Quiz", "Crime Mystery"},
    "11:45 – 12:45": {"SQL – Query Quest", "Potpourri", "Math Treasure Hunt", "Magic Matix"},
    "2:00 – 3:00": {"Fractal Factory", "War of Wits (Shipwreck)"},
}


def _validate_and_price_bulk(attendees_list: list, college_type: str) -> int:
    if not attendees_list:
        raise HTTPException(status_code=400, detail="At least one attendee is required.")

    event_counts = {}
    total_inr = 0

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

        is_ceg = college_type == "ceg" or "ceg" in (attendee.get("college") or "").lower()
        if events:
            total_inr += 60 if is_ceg else 150
        if workshops:
            total_inr += 150

    for event_name, limit in EVENT_LIMITS.items():
        if event_counts.get(event_name, 0) > limit:
            raise HTTPException(
                status_code=400,
                detail=f"Event '{event_name}' allows maximum {limit} participants per team. You selected {event_counts.get(event_name, 0)}.",
            )

    return total_inr * 100  # paise


class BulkOrderRequest(BaseModel):
    registrations: list
    collegeType: str = "other"


@app.post("/register/bulk/order")
async def create_bulk_razorpay_order(payload: BulkOrderRequest):
    amount_paise = _validate_and_price_bulk(payload.registrations, payload.collegeType)
    if amount_paise == 0:
        return {"mode": "free", "amount": 0}

    if demo or payments.gateway is None:
        return {
            "mode": "demo",
            "amount": amount_paise,
            "currency": "INR",
            "eventName": "Mathrix'27 Registration",
        }

    receipt_id = f"mx27_{uuid.uuid4().hex[:16]}"
    order = payments.gateway.order.create(
        {"amount": amount_paise, "currency": "INR", "receipt": receipt_id},
        timeout=12,
    )
    return {
        "mode": accounts.mode,
        "keyId": payments.key,
        "orderId": order["id"],
        "amount": amount_paise,
        "currency": "INR",
        "eventName": "Mathrix'27 Registration",
    }


@app.post("/register/bulk")
async def register_bulk(
    registrations: str = Form(...),
    collegeType: str = Form("other"),
    razorpay_order_id: Optional[str] = Form(None),
    razorpay_payment_id: Optional[str] = Form(None),
    razorpay_signature: Optional[str] = Form(None),
):
    attendees_list = json.loads(registrations)
    if not isinstance(attendees_list, list):
        raise HTTPException(status_code=400, detail="Invalid registrations format")

    amount_paise = _validate_and_price_bulk(attendees_list, collegeType)

    if amount_paise > 0 and not demo and payments.gateway is not None:
        if not (razorpay_order_id and razorpay_payment_id and razorpay_signature):
            raise HTTPException(status_code=400, detail="Payment verification details are required.")
        try:
            payments.gateway.utility.verify_payment_signature(
                {
                    "razorpay_order_id": razorpay_order_id,
                    "razorpay_payment_id": razorpay_payment_id,
                    "razorpay_signature": razorpay_signature,
                }
            )
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature.")

    timestamp = datetime.datetime.now().isoformat()
    group_id = str(uuid.uuid4())
    generated_ids = []
    db = None if demo else MongoDBService()

    for attendee in attendees_list:
        mathrix_id = str(random.randint(100000, 999999))
        txn_id = razorpay_payment_id or (f"FREE-{mathrix_id}" if amount_paise == 0 else f"DEMO-{mathrix_id}")
        data = {
            "fullName": attendee.get("fullName"),
            "email": attendee.get("email"),
            "phone": attendee.get("phone"),
            "college": attendee.get("college"),
            "course": attendee.get("course"),
            "specialization": attendee.get("specialization"),
            "year": attendee.get("year"),
            "foodPreference": attendee.get("foodPreference", ""),
            "transactionId": txn_id,
            "razorpayOrderId": razorpay_order_id or "",
            "events": attendee.get("events", []),
            "workshops": attendee.get("workshops", []),
            "screenshotUrl": "",
            "timestamp": timestamp,
            "mathrixId": mathrix_id,
            "isBulk": True,
            "groupId": group_id,
            "edition": "2027",
        }
        if demo:
            accounts.db.registrations.insert_one(dict(data))
            generated_ids.append(mathrix_id)
        elif db.save_registration(data):
            generated_ids.append(mathrix_id)
        else:
            raise HTTPException(status_code=500, detail=f"Failed to save registration for {attendee.get('email')}")

    return {"status": "success", "message": "Registration successful", "ids": generated_ids}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
