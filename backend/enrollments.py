"""Event catalog, team consent, capacity and participant documents."""
import io
import time
import uuid
from typing import Annotated

import qrcode
from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from accounts import Text, admin, atomic, db, mode, require, student
from utils.db_service import MongoDBService

router = APIRouter(prefix="/api")
User = Annotated[dict, Depends(student)]


class Event(BaseModel):
    name: Text
    edition: str = Field(pattern=r"^\d{4}$")
    size: int = Field(ge=1, le=30)
    fee: int = Field(ge=0, le=10000000)
    perMember: bool = False
    capacity: int = Field(ge=1)
    published: bool = False
    closesAt: int | None = None
    cegFee: int | None = Field(default=None, ge=0)


@router.put("/admin/events/{event_id}", dependencies=[Depends(admin)])
def configure(event_id: str, body: Event):
    import re
    require(re.fullmatch(r"[a-z0-9-]{1,60}", event_id), "Invalid event slug", 400)
    try:
        db.events.update_one({"_id": event_id, "used": {"$lte": body.capacity}},
                             {"$set": body.model_dump(), "$setOnInsert": {"used": 0}}, upsert=True)
    except DuplicateKeyError:
        require(False, "Capacity cannot fall below reserved places")
    return {"ok": True}


def available(event):
    return event and event["published"] and (not event.get("closesAt") or event["closesAt"] > time.time())


@router.get("/events")
def catalog():
    return {"mode": mode, "events": [dict(event, remaining=event["capacity"] - event["used"])
                                     for event in db.events.find() if available(event)]}


def price(event, people):
    fees = [event["cegFee"] if p.get("verifiedCEG") and event.get("cegFee") is not None
            else event["fee"] for p in people]
    return sum(fees) if event["perMember"] else max(fees)


class Draft(BaseModel):
    eventId: Text
    teamName: str = Field(default="", max_length=80)
    members: list[Text] = Field(default_factory=list, max_length=29)


def entry(eid, mid, session=None):
    item = db.enrollments.find_one({"_id": eid, "members": mid}, session=session)
    require(item, "Enrollment not found", 404)
    return item


@router.post("/enrollments")
def create(body: Draft, user: User):
    mid = user["_id"]
    event = db.events.find_one({"_id": body.eventId})
    require(available(event), "Event closed")
    members = [mid] + [m.upper() for m in body.members]
    require(len(set(members)) == len(members) == event["size"], "Check team size and duplicate MIDs")
    people = list(db.students.find({"_id": {"$in": members}}))
    require(len(people) == len(members), "One or more MIDs are invalid")
    require(not db.enrollments.find_one({"members": {"$in": members}, "eventId": body.eventId,
                                          "status": {"$in": ["HELD", "CONFIRMED", "REVIEW"]}}),
            "A member already has a reservation or payment under review")
    doc = dict(_id=uuid.uuid4().hex, eventId=body.eventId, name=event["name"],
               edition=event["edition"], leader=mid, team=body.teamName.strip(),
               members=members, accepted=[mid], amount=price(event, people),
               status="DRAFT", active=False, created=time.time())
    db.enrollments.insert_one(doc)
    return doc


@router.post("/enrollments/{eid}/accept")
def accept(eid: str, user: User):
    result = db.enrollments.update_one({"_id": eid, "members": user["_id"], "status": "DRAFT"},
                                       {"$addToSet": {"accepted": user["_id"]}})
    require(result.matched_count, "Invitation no longer active")
    return entry(eid, user["_id"])


@router.post("/enrollments/{eid}/cancel")
def cancel(eid: str, user: User):
    result = db.enrollments.update_one({"_id": eid, "members": user["_id"], "status": "DRAFT"},
                                       {"$set": {"status": "CANCELLED"}})
    require(result.matched_count, "Only drafts can be cancelled")
    return {"ok": True}


def reserve(item, session):
    # Every capacity change writes this event, serializing competing MongoDB transactions.
    conflict = db.enrollments.find_one({"eventId": item["eventId"],
                                        "status": {"$in": ["HELD", "CONFIRMED", "REVIEW"]},
                                        "members": {"$in": item["members"]}}, session=session)
    if conflict:
        return False
    event = db.events.find_one({"_id": item["eventId"]}, session=session)
    if not available(event) or event["size"] != len(item["members"]):
        return False
    return bool(db.events.update_one({"_id": item["eventId"], "used": {"$lt": event["capacity"]}},
                                     {"$inc": {"used": 1}}, session=session).modified_count)


def hold(eid, mid, expected):
    def run(session):
        item = entry(eid, mid, session)
        require(item["leader"] == mid, "Only the leader can pay", 403)
        require(item["amount"] == expected, "Review the updated total")
        if item["status"] in ("HELD", "CONFIRMED"):
            return item
        require(item["status"] == "DRAFT", "This entry is no longer payable")
        require(set(item["members"]) == set(item["accepted"]), "Waiting for member acceptance")
        event = db.events.find_one({"_id": item["eventId"]}, session=session)
        people = list(db.students.find({"_id": {"$in": item["members"]}}, session=session))
        require(available(event) and event["edition"] == item["edition"] and
                len(people) == len(item["members"]) and price(event, people) == expected,
                "Event terms changed. Cancel the draft and select the event again.")
        require(reserve(item, session), "No places left or a member is already enrolled")
        changes = dict(status="HELD" if expected else "CONFIRMED", active=True,
                       expires=time.time() + 600 if expected else None)
        db.enrollments.update_one({"_id": eid}, {"$set": changes}, session=session)
        return {**item, **changes}
    try:
        return atomic(run)
    except DuplicateKeyError:
        require(False, "A member already has a place")


@router.get("/me/enrollments")
def dashboard(user: User):
    entries = list(db.enrollments.find({"members": user["_id"], "status": {"$ne": "CANCELLED"}})
                   .sort("created", -1))
    paid_entries = [row["_id"] for row in entries if row["leader"] == user["_id"]]
    history = list(db.payments.find({"enrollmentId": {"$in": paid_entries}},
                                    {"enrollmentId": 1, "amount": 1, "status": 1, "refunded": 1}))
    return {"student": user, "entries": entries, "mode": mode, "payments": history}


@router.get("/me/legacy")
def legacy(user: User):
    if mode != "live":
        return []
    return list(MongoDBService().collection.find(
        {"email": user["email"]}, {"_id": 0, "mathrixId": 1, "edition": 1}))


@router.get("/me/legacy/{mid}/ticket")
def legacy_ticket(mid: str, user: User):
    from utils.pdf_service import generate_ticket
    require(mode == "live", "No archived tickets", 404)
    old = MongoDBService().collection.find_one({"email": user["email"], "mathrixId": mid})
    require(old, "Ticket not found", 404)
    return Response(generate_ticket(old).getvalue(), media_type="application/pdf",
                    headers={"Cache-Control": "no-store"})


@router.get("/enrollments/{eid}")
def status(eid: str, user: User):
    return entry(eid, user["_id"])


@router.get("/enrollments/{eid}/documents/{kind}")
def document(eid: str, kind: str, user: User):
    mid = user["_id"]
    item = entry(eid, mid)
    require(item["status"] == "CONFIRMED", "Enrollment not confirmed")
    lines = [item["name"], user["fullName"], mid, f"Entry {eid}"]
    if kind == "receipt":
        require(item["leader"] == mid and item.get("paymentId"), "No receipt available", 403)
        payment = db.payments.find_one({"_id": item["paymentId"]})
        lines += [f"Paid INR {payment['amount']/100:.2f}", payment["_id"],
                  f"Refunded INR {payment['refunded']/100:.2f}"]
    else:
        require(kind == "ticket", "Unknown document", 404)
    buf = io.BytesIO()
    pdf = canvas.Canvas(buf)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(48, 760, f"Mathrix {item['edition']} / {kind.title()}")
    pdf.setFont("Helvetica", 13)
    if mode != "live":
        lines.append("TEST ONLY - NOT VALID FOR ADMISSION")
    for i, line in enumerate(lines):
        pdf.drawString(48, 710 - i * 26, line)
    if kind == "ticket":
        qr = qrcode.make(f"mathrix:{eid}:{mid}").convert("RGB")
        pdf.drawImage(ImageReader(qr), 48, 300, 175, 175)
    pdf.save()
    return Response(buf.getvalue(), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{kind}-{eid}.pdf"',
                             "Cache-Control": "no-store"})


@router.get("/admin/payments", dependencies=[Depends(admin)])
def report():
    events = []
    for event in db.events.find():
        rows = list(db.enrollments.find({"eventId": event["_id"]}))
        payments = list(db.payments.find({"eventId": event["_id"]}))
        events.append(dict(event, entries=rows, payments=payments,
                           gross=sum(p["amount"] for p in payments if p["captured"]),
                           refunded=sum(p["refunded"] for p in payments)))
    students = list(db.students.find({}, {"fullName": 1, "college": 1, "verifiedCEG": 1}))
    return {"events": events, "mode": mode, "students": students}


class Eligibility(BaseModel):
    verifiedCEG: bool


@router.put("/admin/students/{mid}/eligibility", dependencies=[Depends(admin)])
def eligibility(mid: str, body: Eligibility):
    result = db.students.update_one({"_id": mid}, {"$set": body.model_dump()})
    require(result.matched_count, "Unknown MID", 404)
    return {"ok": True}
