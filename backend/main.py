import asyncio
import datetime
import logging
import uuid
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
