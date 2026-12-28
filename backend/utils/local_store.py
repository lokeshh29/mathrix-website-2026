"""Persistent storage for the single-machine registration server."""
import json
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from pymongo.errors import DuplicateKeyError

DB_PATH = Path(__file__).resolve().parents[1] / "registrations.db"


@contextmanager
def connect():
    with closing(sqlite3.connect(DB_PATH)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS payment_groups (
            reference TEXT PRIMARY KEY, group_id TEXT UNIQUE, data TEXT NOT NULL
        )""")
        db.execute("CREATE TABLE IF NOT EXISTS contact_messages (id TEXT PRIMARY KEY, data TEXT NOT NULL)")
        db.execute("CREATE TABLE IF NOT EXISTS payment_images (group_id TEXT PRIMARY KEY, image BLOB NOT NULL)")
        yield db


def check_ready():
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")


def save_group(group, image=None):
    with connect() as db:
        try:
            db.execute("INSERT INTO payment_groups VALUES (?, ?, ?)",
                       (group["transactionId"], group["groupId"], json.dumps(group)))
            if image:
                db.execute("INSERT INTO payment_images VALUES (?, ?)", (group["groupId"], image))
        except sqlite3.IntegrityError as exc:
            raise DuplicateKeyError("Duplicate registration") from exc


def payment_image(group_id):
    with connect() as db:
        row = db.execute("SELECT image FROM payment_images WHERE group_id=?", (group_id,)).fetchone()
        return row[0] if row else None


def groups():
    with connect() as db:
        return [json.loads(row[0]) for row in db.execute("SELECT data FROM payment_groups")]


def group_for_mid(mid):
    with connect() as db:
        row = db.execute("""
            SELECT g.data FROM payment_groups AS g, json_each(g.data, '$.attendees') AS a
            WHERE json_extract(a.value, '$.mathrixId') = ? LIMIT 1
        """, (mid,)).fetchone()
        return json.loads(row[0]) if row else None


def update_group(group_id, *, verified_at=None, remove_mid=None):
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT data FROM payment_groups WHERE group_id=?", (group_id,)).fetchone()
        if not row:
            return False
        group = json.loads(row[0])
        if verified_at:
            if group["paymentStatus"] != "pending" or not group["attendees"]:
                return False
            group.update(paymentStatus="verified", verifiedAt=verified_at)
        else:
            remaining = [a for a in group["attendees"] if a["mathrixId"] != remove_mid]
            if len(remaining) == len(group["attendees"]):
                return False
            group["attendees"] = remaining
            if not remaining:
                db.execute("DELETE FROM payment_images WHERE group_id=?", (group_id,))
        db.execute("UPDATE payment_groups SET data=? WHERE group_id=?", (json.dumps(group), group_id))
        return True


def set_email_state(group_id, mid, expected, changes):
    """Claim or finish a single attendee's email under a short write lock."""
    with connect() as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT data FROM payment_groups WHERE group_id=?", (group_id,)).fetchone()
        if not row:
            return False
        group = json.loads(row[0])
        person = next((a for a in group["attendees"] if a["mathrixId"] == mid), None)
        if (group["paymentStatus"] != "verified" or not person
                or person.get("emailStatus") not in expected):
            return False
        person.update(changes)
        db.execute("UPDATE payment_groups SET data=? WHERE group_id=?", (json.dumps(group), group_id))
        return True


def save_message(message):
    with connect() as db:
        db.execute("INSERT INTO contact_messages VALUES (?, ?)", (message["id"], json.dumps(message)))


def messages():
    with connect() as db:
        return [json.loads(row[0]) for row in db.execute("SELECT data FROM contact_messages ORDER BY rowid DESC")]


def delete_message(message_id):
    with connect() as db:
        return db.execute("DELETE FROM contact_messages WHERE id=?", (message_id,)).rowcount
