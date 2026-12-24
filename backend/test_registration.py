"""Run in a fresh process with python -m unittest test_registration."""
import os
import unittest
import json

os.environ.update(REGISTRATION_MODE="demo", ADMIN_SECRET="test-only")
from fastapi.testclient import TestClient
from main import app
import accounts
from accounts import db


class RegistrationTests(unittest.TestCase):
    def setUp(self):
        self.assertTrue(accounts.demo)
        db.client.drop_database(db.name)
        accounts.setup()
        self.client = TestClient(app)
        self.alice = self.login("alice")
        self.bob = self.login("bob")

    def login(self, name):
        email = name + "@example.com"
        challenge = self.client.post("/api/auth/code", json={"email": email}).json()
        data = dict(email=email, code=challenge["demoCode"], profile=dict(
            fullName=name, phone="1234567890", college="CEG", department="CS", course="BE", year=1))
        response = self.client.post("/api/auth/verify", json=data)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.client.post("/api/auth/verify", json=data).status_code, 400)
        return {"Authorization": "Bearer " + response.json()["token"]}

    def post(self, path, body=None, user=None, expected=200):
        res = self.client.post("/api/" + path, json=body or {}, headers=user or self.alice)
        self.assertEqual(res.status_code, expected, res.text)
        return res.json()

    def draft(self, event="sql", **kwargs):
        return self.post("enrollments", dict(eventId=event, **kwargs))["_id"]

    def test_bulk_registration(self):
        attendee = dict(fullName="Alice", email="alice@example.com", events=["Math Quiz"])
        response = self.client.post("/register/bulk", data={"registrations": json.dumps([attendee])})
        self.assertEqual(response.status_code, 200, response.text)
        mid = response.json()["ids"][0]
        self.assertEqual(db.registrations.find_one({"mathrixId": mid})["events"], attendee["events"])
        attendee["events"].append("Brain to Byte")
        response = self.client.post("/register/bulk", data={"registrations": json.dumps([attendee])})
        self.assertEqual(response.status_code, 400)

    def test_confirmation_and_documents(self):
        eid = self.draft()
        url = "enrollments/" + eid
        result = self.post(url + "/confirm")
        self.assertEqual(result["status"], "CONFIRMED")
        self.assertEqual(self.post(url + "/confirm"), result)
        self.assertEqual(db.events.find_one({"_id": "sql"})["used"], 1)
        self.post("enrollments", dict(eventId="sql"), expected=409)
        path = "/api/" + url + "/documents/ticket"
        self.assertEqual(self.client.get(path, headers=self.bob).status_code, 404)
        self.assertTrue(self.client.get(path, headers=self.alice).content.startswith(b"%PDF"))
        self.assertEqual(self.client.get("/api/me/enrollments").status_code, 401)

    def test_team_consent_and_report(self):
        bob = db.students.find_one({"email": "bob@example.com"})["_id"]
        eid = self.draft("code", members=[bob])
        confirm = f"enrollments/{eid}/confirm"
        self.post(confirm, expected=409)
        self.post(f"enrollments/{eid}/accept", user=self.bob)
        self.post(confirm, user=self.bob, expected=403)
        self.post(confirm)
        path = f"/api/enrollments/{eid}/documents/"
        self.assertEqual(self.client.get(path + "ticket", headers=self.bob).status_code, 200)
        report = self.client.get("/api/admin/enrollments", headers={"X-Admin-Secret":"test-only"}).json()
        event = next(row for row in report["events"] if row["_id"] == "code")
        self.assertEqual(event["entries"][0]["_id"], eid)

    def test_event_management_and_eligibility(self):
        event = dict(edition="2027", fee=2500, cegFee=0, name="Workshop", size=1,
                     capacity=1, published=True)
        admin = {"X-Admin-Secret":"test-only"}
        url = "/api/admin/events/workshop"
        self.assertEqual(self.client.put(url, json=event, headers=self.alice).status_code, 401)
        self.assertEqual(self.client.put(url, json=event, headers=admin).status_code, 200)
        eid = self.draft("workshop")
        mid = db.students.find_one({"email":"alice@example.com"})["_id"]
        self.assertEqual(db.enrollments.find_one({"_id":eid})["amount"], 2500)
        res = self.client.put(f"/api/admin/students/{mid}/eligibility",
                              json={"verifiedCEG": True}, headers=admin)
        self.assertEqual(res.status_code, 200)
        self.post(f"enrollments/{eid}/confirm", expected=409)
        self.post(f"enrollments/{eid}/cancel")
        eid = self.draft("workshop")
        self.assertEqual(self.post(f"enrollments/{eid}/confirm")["status"], "CONFIRMED")

    def test_capacity(self):
        db.events.update_one({"_id":"sql"}, {"$set":{"capacity":1}})
        eid = self.draft()
        self.post(f"enrollments/{eid}/confirm")
        other = self.post("enrollments", dict(eventId="sql"), user=self.bob)["_id"]
        self.post(f"enrollments/{other}/confirm", user=self.bob, expected=409)
