"""Razorpay adapter. Browser, webhook and recovery jobs share one settlement path."""
import json
import logging
import os
import time
import uuid

import razorpay
from fastapi import APIRouter, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError

from accounts import Text, atomic, db, demo, mode, require
from enrollments import User, entry, hold, reserve

router = APIRouter(prefix="/api")
log = logging.getLogger(__name__)
key = os.getenv("RAZORPAY_KEY_ID")
gateway = razorpay.Client(auth=(key, os.getenv("RAZORPAY_KEY_SECRET"))) if mode in ("test", "live") else None


class Quote(BaseModel):
    amount: int = Field(ge=0)


def create_order(item):
    # The enrollment ID is the stable idempotency key for all checkout retries.
    eid = item["_id"]
    order = dict(_id=eid, enrollmentId=eid, amount=item["amount"], created=time.time())
    try:
        db.orders.insert_one(order)
    except DuplicateKeyError:
        previous = db.orders.find_one({"_id": eid})
        require(previous.get("orderId"), "Order pending verification. Refresh My Events shortly.")
        return previous
    try:
        if demo:
            provider_id = "demo_" + eid
        else:
            response = gateway.order.create(dict(amount=item["amount"], currency="INR",
                                                 receipt=eid, notes={"eventId": item["eventId"]}), timeout=12)
            provider_id = response["id"]
    except Exception:
        # A timeout does not prove that the order was never created.
        log.exception("Uncertain order %s", eid)
        raise HTTPException(503, "Order creation pending. Check My Events before retrying.")
    db.orders.update_one({"_id": eid}, {"$set": {"orderId": provider_id}})
    return dict(order, orderId=provider_id)


@router.post("/enrollments/{eid}/checkout")
def checkout(eid: str, body: Quote, user: User):
    require(os.getenv("PAUSE_CHECKOUT") != "1", "Checkout temporarily paused", 503)
    item = hold(eid, user["_id"], body.amount)
    if item["status"] == "CONFIRMED":
        return {"status": "CONFIRMED"}
    require(item["expires"] > time.time(), "Reservation expired. Refresh My Events.")
    order = create_order(item)
    return dict(mode=mode, keyId=key if not demo else None, orderId=order["orderId"],
                amount=item["amount"], currency="INR", eventName=item["name"], status="HELD")


def record(order, payment):
    require(payment["order_id"] == order["orderId"] and payment["amount"] == order["amount"]
            and payment["currency"] == "INR", "Payment does not match this order", 400)
    pid, eid = payment["id"], order["_id"]
    captured = payment["status"] in ("captured", "refunded")

    def run(session):
        item = db.enrollments.find_one({"_id": eid}, session=session)
        old = db.payments.find_one({"_id": pid}, session=session)
        if old and old["captured"] and not captured:
            return
        refunded = max((old or {}).get("refunded", 0), payment.get("amount_refunded") or 0)
        extra = bool(item.get("paymentId") and item["paymentId"] != pid)
        details = dict(orderId=order["orderId"], eventId=item["eventId"], enrollmentId=eid,
                       amount=order["amount"], currency="INR", captured=captured, refunded=refunded,
                       status=payment["status"], review=extra and captured, updated=time.time())
        db.payments.update_one({"_id": pid}, {"$set": details}, upsert=True, session=session)
        if not captured or extra:
            return
        if item.get("paymentId") == pid and refunded == 0:
            return
        changes = {"paymentId": pid}
        if refunded >= order["amount"]:
            if item["active"]:
                db.events.update_one({"_id": item["eventId"]}, {"$inc": {"used": -1}}, session=session)
            changes.update(status="REFUNDED", active=False)
        elif item["active"] or (item["status"] == "EXPIRED" and reserve(item, session)):
            changes.update(status="CONFIRMED", active=True)
        else:
            changes.update(status="REVIEW", active=False)
        db.enrollments.update_one({"_id": eid}, {"$set": changes}, session=session)
    atomic(run)


class Verification(BaseModel):
    enrollmentId: Text
    razorpay_order_id: Text
    razorpay_payment_id: Text
    razorpay_signature: Text


@router.post("/payments/verify")
def verify(body: Verification, user: User):
    require(not demo, "Use the demo checkout", 400)
    item = entry(body.enrollmentId, user["_id"])
    order = db.orders.find_one({"_id": item["_id"]})
    require(item["leader"] == user["_id"] and order and order.get("orderId") == body.razorpay_order_id,
            "Invalid order", 403)
    try:
        gateway.utility.verify_payment_signature(dict(razorpay_order_id=order["orderId"],
                                                       razorpay_payment_id=body.razorpay_payment_id,
                                                       razorpay_signature=body.razorpay_signature))
    except (razorpay.errors.SignatureVerificationError, TypeError):
        raise HTTPException(400, "Invalid checkout signature")
    payment = gateway.payment.fetch(body.razorpay_payment_id, timeout=10)
    require(payment["id"] == body.razorpay_payment_id, "Unexpected payment", 400)
    record(order, payment)
    return entry(item["_id"], user["_id"])


if demo:
    @router.post("/demo/{eid}/{outcome}")
    def simulate(eid: str, outcome: str, user: User):
        item = entry(eid, user["_id"])
        require(item["leader"] == user["_id"] and item["status"] == "HELD"
                and item["expires"] > time.time() and outcome in ("failed", "captured"), "Invalid demo attempt")
        order = db.orders.find_one({"_id": eid})
        require(order and order.get("orderId"), "Start checkout first")
        pid = "demo_pay_" + (eid if outcome == "captured" else uuid.uuid4().hex)
        record(order, dict(order_id=order["orderId"], amount=order["amount"], id=pid,
                           currency="INR", status=outcome))
        return entry(eid, user["_id"])


def process_event(event):
    payment = gateway.payment.fetch(event["payment"], timeout=10)
    order = db.orders.find_one({"orderId": payment.get("order_id")})
    if order:
        record(order, payment)
    db.webhook_events.update_one({"_id": event["_id"]}, {"$set": {"done": True}})


def enqueue(raw, signature, event_id):
    try:
        gateway.utility.verify_webhook_signature(raw.decode("utf-8"), signature,
                                                  os.environ["RAZORPAY_WEBHOOK_SECRET"])
    except (razorpay.errors.SignatureVerificationError, UnicodeError, TypeError):
        raise HTTPException(400, "Invalid webhook signature")
    data = json.loads(raw)
    payload = data["payload"]
    pid = payload.get("payment", {}).get("entity", {}).get("id")
    if data["event"] == "refund.processed":
        pid = payload["refund"]["entity"]["payment_id"]
    if pid:
        db.webhook_events.update_one({"_id": event_id}, {"$setOnInsert": dict(
            payment=pid, done=False, received=time.time())}, upsert=True)
    return {"ok": True}


@router.post("/payments/webhook")
async def webhook(request: Request, x_razorpay_signature: str = Header(""),
                  x_razorpay_event_id: str = Header("")):
    require(gateway and x_razorpay_event_id, "Webhook unavailable", 400)
    return await run_in_threadpool(enqueue, await request.body(), x_razorpay_signature, x_razorpay_event_id)


def reconcile(item):
    eid = item["_id"]
    order = db.orders.find_one({"_id": eid})
    if order and not demo:
        if not order.get("orderId"):
            if time.time() - order["created"] < 30:
                return
            matches = gateway.order.all({"receipt": eid}, timeout=10)["items"]
            match = next((o for o in matches if o.get("receipt") == eid and
                          o["currency"] == "INR" and o["amount"] == order["amount"]), None)
            if match:
                order["orderId"] = match["id"]
                db.orders.update_one({"_id": eid}, {"$set": {"orderId": match["id"]}})
        if order.get("orderId"):
            for payment in gateway.order.payments(order["orderId"], timeout=10)["items"]:
                record(order, payment)

    def release(session):
        result = db.enrollments.update_one({"_id": eid, "status": "HELD", "expires": {"$lte": time.time()}},
                                           {"$set": dict(active=False, status="EXPIRED")}, session=session)
        if result.modified_count:
            db.events.update_one({"_id": item["eventId"]}, {"$inc": {"used": -1}}, session=session)
    if item["expires"] <= time.time():
        atomic(release)


def recover():
    for collection, query, action in [
        (db.webhook_events, {"done": False}, process_event),
        (db.enrollments, {"status": "HELD"}, reconcile),
    ]:
        for row in collection.find(query):
            try:
                action(row)
            except Exception:
                log.exception("Retrying %s for %s later", action.__name__, row["_id"])
