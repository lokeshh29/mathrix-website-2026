"""Run in a fresh process with python -m unittest test_registration."""
import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import json
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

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

    def bulk(self, people, ref="012345678901", college="other"):
        return self.client.post("/register/bulk", data={
            "registrations": json.dumps(people), "transactionId": ref, "collegeType": college,
        })

    def attendee(self, name="Alice"):
        return dict(fullName=name, email=name.lower()+"@example.com", phone="1234567890",
                    college="CEG, Anna University", year="1", course="BE", specialization="CS",
                    foodPreference="Veg", events=["SQL – Query Quest"])

    def test_food_preference_only_required_for_other_colleges(self):
        attendee = self.attendee()
        del attendee["foodPreference"]
        self.assertEqual(self.bulk([attendee], college="other").status_code, 400)
        result = self.bulk([attendee], college="ceg")
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["amountDue"], 50)

    def test_payment_quote(self):
        alice = self.attendee()
        bob = self.attendee("Bob")
        bob["workshops"] = ["Agentic AI Workshop"]

        def quote(people, college="other"):
            return self.client.post("/register/bulk/quote", data={
                "registrations": json.dumps(people), "collegeType": college,
            }).json()

        self.assertEqual(quote([alice], "ceg"), {"amountDue": 50, "demo": True})
        with patch.object(accounts, "mode", "live"), patch("main.registration_groups"):
            for people, college, total in [
                ([alice], "ceg", 50), ([dict(bob, events=[])], "ceg", 100),
                ([dict(bob, events=[])], "other", 100), ([bob], "other", 250),
                ([alice], "other", 150), ([bob], "ceg", 150),
                ([alice, bob], "ceg", 200), ([alice, bob], "other", 400),
            ]:
                result = quote(people, college)
                self.assertEqual(result["amountDue"], total)
                uri = urlsplit(result["uri"])
                self.assertEqual((uri.scheme, uri.netloc), ("upi", "pay"))
                params = parse_qs(uri.query)
                self.assertEqual(params["pa"], ["10496975761@sbi"])
                self.assertEqual(params["pn"], ["MATHEMATICS COLLOQUIUM"])
                self.assertEqual(params["am"], [f"{total}.00"])
                self.assertEqual(params["cu"], ["INR"])
                self.assertTrue(result["qr"].startswith("data:image/png;base64,"))
        self.assertEqual(db.registration_groups.count_documents({}), 0)

    def test_quote_from_local_frontend_ports(self):
        people = [dict(self.attendee(name), events=["Brain to Byte"]) for name in ("Alice", "Bob")]
        for origin in ("http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5174"):
            response = self.client.post("/register/bulk/quote", headers={"Origin": origin},
                                        data={"registrations": json.dumps(people), "collegeType": "other"})
            self.assertEqual(response.headers.get("access-control-allow-origin"), origin)
            self.assertEqual(response.json()["amountDue"], 300)
        self.assertEqual(db.registration_groups.count_documents({}), 0)

    def test_bulk_registration(self):
        attendee = self.attendee()
        for ref in ("", "  ", "123", "12345678901", "1234567890123", "A12345678901", "123456-89012", "１２３４５６７８９０１２"):
            self.assertEqual(self.bulk([attendee], ref).status_code, 400)
        attendee["events"].append("Potpourri")
        self.assertEqual(self.bulk([attendee]).status_code, 400)
        self.assertEqual(db.registration_groups.count_documents({}), 0)
        attendee["events"].pop()
        result = self.bulk([attendee])
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["amountDue"], 150)
        self.assertEqual(result.json()["status"], "pending")
        self.assertEqual(self.bulk([attendee], "  012345678901 ").status_code, 409)
        self.assertEqual(db.registration_groups.count_documents({}), 1)

    def test_local_payment_review(self):
        with TemporaryDirectory() as directory, patch("main.local", True), \
                patch.object(accounts, "mode", "disabled"), \
                patch("main.local_store.DB_PATH", Path(directory) / "test.db"):
            attendee = self.attendee()
            del attendee["foodPreference"]
            quote = self.client.post("/register/bulk/quote", data={
                "registrations": json.dumps([attendee]), "collegeType": "ceg",
            }).json()
            self.assertEqual(quote["amountDue"], 50)
            self.assertIn("am=50.00", quote["uri"])
            self.check_group_payment_review()
            self.assertEqual(self.bulk([attendee], college="ceg").status_code, 409)

    def test_group_payment_review(self):
        self.check_group_payment_review()

    def check_group_payment_review(self):
        people = [self.attendee(), self.attendee("Bob")]
        people[0]["workshops"] = ["Agentic AI Workshop"]
        result = self.bulk(people, college="ceg").json()
        self.assertEqual(result["amountDue"], 200)
        admin = {"X-Admin-Secret": "test-only"}
        rows = self.client.get("/registrations", headers=admin).json()["registrations"]
        self.assertEqual([row["mathrixId"] for row in rows], result["ids"])
        self.assertEqual({row["transactionId"] for row in rows}, {"012345678901"})
        self.assertEqual({row["paymentStatus"] for row in rows}, {"pending"})
        path = "/registration-groups/" + rows[0]["groupId"]
        self.assertEqual(self.client.put(path + "/verify").status_code, 401)
        self.assertEqual(self.client.put(path + "/verify", headers=admin).status_code, 200)
        self.assertEqual(self.client.put(path + "/verify", headers=admin).status_code, 409)
        self.assertEqual(self.client.delete(path + "/" + result["ids"][0], headers=admin).status_code, 200)
        rows = self.client.get("/registrations", headers=admin).json()["registrations"]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["fullName"], "Bob")
        self.assertEqual(rows[0]["paymentStatus"], "verified")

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
