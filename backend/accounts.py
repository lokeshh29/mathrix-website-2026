"""Student identity, environment isolation and database setup."""
import hashlib
import os
import secrets
import smtplib
import ssl
import threading
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, Field, StringConstraints
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from utils.db_service import get_mongo_client

# Keep existing deployments on their configured database and demo mode.
mode = os.getenv("REGISTRATION_MODE", os.getenv("PAYMENT_MODE", "disabled"))
if mode not in {"disabled", "demo", "test", "live"}:
    raise RuntimeError("Invalid REGISTRATION_MODE")
demo = mode == "demo"
if demo:
    import mongomock
    db = mongomock.MongoClient().demo
else:
    db = get_mongo_client()[f"mathrix_{mode}"]

router = APIRouter(prefix="/api")
lock = threading.RLock()


def require(condition, message, code=409):
    if not condition:
        raise HTTPException(code, message)


def atomic(callback):
    if demo:
        with lock:
            return callback(None)
    with db.client.start_session() as session:
        return session.with_transaction(callback)


def setup():
    if mode == "disabled":
        return
    if not demo:
        for name in ["MONGO_URI", "SMTP_HOST", "SMTP_FROM"]:
            if not os.getenv(name):
                raise RuntimeError(f"Missing {name}")
        hello = db.client.admin.command("hello")
        if not (hello.get("setName") or hello.get("msg") == "isdbgrid"):
            raise RuntimeError("Enrollment requires MongoDB transactions")
        db.enrollments.create_index(
            [("eventId", 1), ("members", 1)], unique=True,
            partialFilterExpression={"active": True})
    db.students.create_index("email", unique=True)
    db.enrollments.create_index("members")
    db.sessions.create_index("expires", expireAfterSeconds=0)
    db.codes.create_index("expires", expireAfterSeconds=0)
    db.limits.create_index("expires", expireAfterSeconds=0)
    if demo:
        for key, name, size, fee in [
            ("sql", "SQL – Query Quest", 1, 5000),
            ("code", "Code Matrix", 2, 10000),
            ("auction", "IPL Auction", 4, 20000),
            ("intro", "Mathrix Open Session", 1, 0),
        ]:
            db.events.update_one({"_id": key}, {"$setOnInsert": dict(
                name=name, edition="2027", size=size, fee=fee, capacity=30,
                used=0, published=True, perMember=False)}, upsert=True)


# NOTE: Temporary hardcoded fallback because ADMIN_SECRET could not be added
# in the Vercel environment variables. Change this and move to Vercel env later.
DEFAULT_ADMIN_SECRET = "mathrix-admin-123"


def get_admin_secret() -> str:
    return os.getenv("ADMIN_SECRET") or DEFAULT_ADMIN_SECRET


def admin(x_admin_secret: str = Header("")):
    password = get_admin_secret()
    require(password and secrets.compare_digest(password.encode(), x_admin_secret.encode()),
            "Unauthorized", 401)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def token(authorization: str):
    return digest(authorization.removeprefix("Bearer "))


def student(authorization: str = Header("")):
    session = db.sessions.find_one({"_id": token(authorization),
                                    "expires": {"$gt": datetime.now(timezone.utc)}})
    require(session, "Sign in to continue", 401)
    return db.students.find_one({"_id": session["mid"]})


Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class Email(BaseModel):
    email: str = Field(max_length=254, pattern=r"^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$")


class Profile(BaseModel):
    fullName: Text
    phone: str = Field(pattern=r"^[0-9]{10}$")
    college: Text
    department: Text
    course: Text
    year: int = Field(ge=1, le=8)


class Login(Email):
    code: str = Field(pattern=r"^\d{6}$")
    profile: Profile | None = None


@router.post("/auth/code")
def send_code(body: Email, request: Request):
    email = body.email.lower()
    now = time.time()
    ip = request.client.host if request.client else "unknown"
    bucket = db.limits.find_one_and_update(
        {"_id": f"{ip}:{int(now // 600)}"}, {"$inc": {"n": 1},
         "$setOnInsert": {"expires": datetime.now(timezone.utc) + timedelta(minutes=15)}},
        upsert=True, return_document=ReturnDocument.AFTER)
    require(bucket["n"] <= 30, "Too many requests. Try again in ten minutes.", 429)
    code = f"{secrets.randbelow(1000000):06d}"
    try:
        db.codes.update_one({"_id": email, "sent": {"$lt": now - 45}},
                            {"$set": dict(sent=now, attempts=0, code=digest(code),
                                          expires=datetime.now(timezone.utc) + timedelta(minutes=5))}, upsert=True)
    except DuplicateKeyError:
        raise HTTPException(429, "Wait 45 seconds before requesting another code.")
    if demo:
        return {"demoCode": code}
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = os.environ["SMTP_FROM"], email, "Mathrix sign-in code"
    msg.set_content(f"Your code is {code}. It expires in five minutes.")
    try:
        with smtplib.SMTP(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "587")), timeout=10) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            if os.getenv("SMTP_USER"):
                smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            smtp.send_message(msg)
    except (OSError, smtplib.SMTPException):
        raise HTTPException(503, "Could not deliver email. Please try again later.")
    return {"sent": True}


@router.post("/auth/verify")
def login(body: Login):
    email = body.email.lower()
    challenge = db.codes.find_one_and_update(
        {"_id": email, "sent": {"$gt": time.time() - 300}, "attempts": {"$lt": 5}},
        {"$inc": {"attempts": 1}})
    require(challenge and secrets.compare_digest(challenge["code"], digest(body.code)),
            "Incorrect or expired code", 400)
    user = db.students.find_one({"email": email})
    if not user and not body.profile:
        return {"needsProfile": True}
    require(db.codes.delete_one({"_id": email, "sent": challenge["sent"]}).deleted_count,
            "Code already used", 400)
    if not user:
        counter = db.counters.find_one_and_update(
            {"_id": "mid"}, {"$inc": {"value": 1}}, upsert=True,
            return_document=ReturnDocument.AFTER)
        user = dict(_id=f"MX27{counter['value']:05d}", email=email, **body.profile.model_dump())
        db.students.insert_one(user)
    key = secrets.token_urlsafe(32)
    db.sessions.insert_one(dict(_id=digest(key), mid=user["_id"],
                                expires=datetime.now(timezone.utc) + timedelta(days=7)))
    return {"token": key, "mid": user["_id"]}


@router.post("/auth/logout")
def logout(authorization: str = Header("")):
    db.sessions.delete_one({"_id": token(authorization)})
    return {"ok": True}
