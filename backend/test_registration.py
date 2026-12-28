"""Run in a fresh process with python -m unittest test_registration."""
import os
import io
from PIL import Image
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

    def bulk(self, people, ref="012345678901", college="other", image=True):
        files = {}
        if image:
            buf = io.BytesIO()
            Image.new("RGB", (100, 200), "white").save(buf, "PNG")
            files["screenshot"] = ("payment.png", buf.getvalue(), "image/png")
        return self.client.post("/register/bulk", files=files, data={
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
        result = self.bulk([attendee], ref="", college="ceg", image=False)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["amountDue"], 0)

    def test_payment_quote(self):
        alice = self.attendee()
        bob = self.attendee("Bob")
        bob["workshops"] = ["Agentic AI Workshop"]

        def quote(people, college="other"):
            return self.client.post("/register/bulk/quote", data={
                "registrations": json.dumps(people), "collegeType": college,
            }).json()

        self.assertEqual(quote([alice], "ceg"), {"amountDue": 0, "demo": True})
        with patch.object(accounts, "mode", "live"), patch("main.registration_groups"):
            self.assertEqual(quote([alice], "ceg"), {"amountDue": 0})
            for people, college, total in [
                ([dict(bob, events=[])], "ceg", 100),
                ([dict(bob, events=[])], "other", 100), ([bob], "other", 250),
                ([alice], "other", 150), ([bob], "ceg", 100),
                ([alice, bob], "ceg", 100), ([alice, bob], "other", 400),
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

    def test_acknowledgement_three_pairs_on_a4(self):
        from receipt import acknowledgement
        from reportlab.lib.pagesizes import A4
        record = dict(fullName="Sample Student", college="Sample College", amount=250,
                      verifiedAt="2027-01-10T12:30:00", mathrixId="ABCDEF123456",
                      schedule=[{"name": "Math Wizz"}, {"name": "Agentic AI Workshop"}])
        with patch.object(acknowledgement, "draw_panel", wraps=acknowledgement.draw_panel) as panels:
            pdf = acknowledgement.render(record)
        self.assertEqual(pdf.count(b"/Type /Page\n"), 1)
        self.assertEqual(panels.call_count, 6)
        for index, call in enumerate(panels.call_args_list):
            _, x, y, width, height, data, label = call.args
            self.assertAlmostEqual(height, A4[1] / 3)
            self.assertAlmostEqual(y, (2 - index // 2) * A4[1] / 3)
            self.assertEqual(width, A4[0] / 2)
            self.assertEqual(x, (index % 2) * width)
            self.assertEqual(label, ["Office Copy", "Student Copy"][index % 2])
            self.assertEqual(data, record)

    def test_invalid_upload_and_programme(self):
        data = {"transactionId": "012345678901", "registrations": json.dumps([self.attendee()])}
        for content, code in [(b"not an image", 400), (b"x" * (5 * 1024 * 1024 + 1), 413)]:
            response = self.client.post("/register/bulk", data=data,
                                        files={"screenshot": ("proof.png", content, "image/png")})
            self.assertEqual(response.status_code, code)
        for event in ("Unknown", "Brain to Byte"):
            self.assertEqual(self.bulk([dict(self.attendee(), events=[event])]).status_code, 400)
        self.assertEqual(self.bulk([self.attendee()], image=False).status_code, 200)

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

    def test_free_ceg_events(self):
        self.check_free_ceg_events()

    def test_local_free_ceg_events(self):
        with TemporaryDirectory() as directory, patch("main.local", True), patch.object(
                accounts, "mode", "disabled"), patch("main.local_store.DB_PATH", Path(directory) / "test.db"):
            self.check_free_ceg_events()

    def check_free_ceg_events(self):
        admin = {"X-Admin-Secret": "test-only"}
        for name in ("Alice", "Bob"):
            result = self.client.post("/register/bulk", data={
                "registrations": json.dumps([self.attendee(name)]), "collegeType": "ceg",
            })
            self.assertEqual(result.status_code, 200, result.text)
            self.assertEqual(result.json()["amountDue"], 0)
            self.assertFalse(result.json()["transactionId"])
            self.assertEqual(result.json()["status"], "verified")
            mid = {"mid": result.json()["ids"][0]}
            pdf = self.client.post("/acknowledgements/download", json=mid)
            self.assertTrue(pdf.content.startswith(b"%PDF"))
            record = self.client.post("/acknowledgements/status", json=mid).json()
            self.assertEqual((record["status"], record["amount"]), ("verified", 0))
        rows = self.client.get("/registrations", headers=admin).json()["registrations"]
        self.assertEqual(len({row["groupId"] for row in rows}), 2)
        self.assertFalse(rows[0]["screenshotUrl"])
        self.assertEqual(rows[0]["verifiedAt"], rows[0]["timestamp"])
        path = "/registration-groups/" + rows[0]["groupId"] + "/verify"
        self.assertEqual(self.client.put(path, headers=admin).status_code, 409)
        paid = dict(self.attendee(), workshops=["Agentic AI Workshop"])
        self.assertEqual(self.bulk([paid], ref="", college="ceg", image=False).status_code, 400)

    def test_local_payment_review(self):
        with TemporaryDirectory() as directory, patch("main.local", True), \
                patch.object(accounts, "mode", "disabled"), \
                patch("main.local_store.DB_PATH", Path(directory) / "test.db"):
            attendee = self.attendee()
            del attendee["foodPreference"]
            quote = self.client.post("/register/bulk/quote", data={
                "registrations": json.dumps([attendee]), "collegeType": "ceg",
            }).json()
            self.assertEqual(quote, {"amountDue": 0})
            attendee["workshops"] = ["Agentic AI Workshop"]
            self.assertEqual(self.bulk([attendee], college="ceg", image=False).status_code, 400)
            self.check_group_payment_review()
            self.assertEqual(self.bulk([attendee], college="ceg").status_code, 409)

    def test_email_retry_and_concurrent_claim(self):
        import smtplib
        admin = {"X-Admin-Secret": "test-only"}
        result = self.bulk([self.attendee(), self.attendee("Bob")]).json()
        group_id = db.registration_groups.find_one()["groupId"]
        self.client.put("/registration-groups/" + group_id + "/verify", headers=admin)

        def send(index=0):
            return self.client.post("/acknowledgements/email", headers=admin,
                                    json={"mid": result["ids"][index]})

        def check_concurrent_send(message):
            self.assertEqual(send().status_code, 409)

        with patch("main.demo", False), patch.dict(os.environ, SMTP_HOST="example.com",
                SMTP_FROM="team@example.com", SMTP_USER=""), patch("smtplib.SMTP") as smtp:
            submit = smtp.return_value.send_message
            submit.side_effect = smtplib.SMTPDataError(550, b"Rejected")
            self.assertEqual(send().status_code, 502)
            submit.side_effect = check_concurrent_send
            self.assertEqual(send().status_code, 200)
            submit.side_effect = smtplib.SMTPServerDisconnected()
            self.assertEqual(send(1).status_code, 502)
            self.assertEqual(send(1).status_code, 409)
            self.assertEqual(submit.call_count, 3)
            people = db.registration_groups.find_one()["attendees"]
            self.assertEqual([p["emailStatus"] for p in people], ["sent", "unknown"])

    def test_group_payment_review(self):
        self.check_group_payment_review()

    def check_group_payment_review(self):
        people = [self.attendee(), self.attendee("Bob")]
        people[0]["workshops"] = ["Agentic AI Workshop"]
        result = self.bulk(people, college="ceg").json()
        self.assertEqual(result["amountDue"], 100)
        admin = {"X-Admin-Secret": "test-only"}
        rows = self.client.get("/registrations", headers=admin).json()["registrations"]
        self.assertEqual([row["mathrixId"] for row in rows], result["ids"])
        self.assertEqual({row["transactionId"] for row in rows}, {"012345678901"})
        self.assertEqual({row["paymentStatus"] for row in rows}, {"pending"})
        self.assertNotIn("paymentImage", rows[0])
        url = rows[0]["screenshotUrl"]
        self.assertEqual(self.client.get(url).status_code, 401)
        proof = self.client.get(url, headers=admin)
        self.assertEqual(proof.status_code, 200)
        self.assertEqual(proof.headers["cache-control"], "no-store")
        self.assertEqual(Image.open(io.BytesIO(proof.content)).size, (100, 200))
        mid = {"mid": result["ids"][0].lower()}

        def ack(action, headers=None):
            return self.client.post("/acknowledgements/" + action, json=mid, headers=headers)

        # Even the event-only teammate waits when the group includes a paid workshop.
        self.assertEqual(self.client.post("/acknowledgements/download",
                                         json={"mid": result["ids"][1]}).status_code, 409)
        self.assertEqual(ack("status").json(), {"status": "pending"})
        self.assertEqual(ack("download").status_code, 409)
        self.assertEqual(ack("email", admin).status_code, 409)
        path = "/registration-groups/" + rows[0]["groupId"]
        self.assertEqual(self.client.put(path + "/verify").status_code, 401)
        self.assertEqual(self.client.put(path + "/verify", headers=admin).status_code, 200)
        self.assertEqual(self.client.put(path + "/verify", headers=admin).status_code, 409)
        record = ack("status").json()
        self.assertEqual(record["fullName"], "Alice")
        self.assertEqual(record["amount"], 100)
        self.assertEqual(len(record["schedule"]), 2)
        self.assertNotIn("Bob", str(record))
        self.assertNotIn("email", record)
        self.assertNotIn("transactionId", record)
        from receipt import acknowledgement
        with patch.object(acknowledgement, "draw_panel", wraps=acknowledgement.draw_panel) as panels:
            pdf = ack("download").content
            self.assertEqual([call.args[-1] for call in panels.call_args_list],
                             ["Office Copy", "Student Copy"] * 3)
        self.assertTrue(pdf.startswith(b"%PDF"))
        self.assertEqual(ack("email").status_code, 401)
        self.assertEqual(ack("email", admin).json()["status"], "preview")
        with patch("main.demo", False), patch.dict(os.environ, SMTP_HOST="example.com",
                SMTP_FROM="team@example.com", SMTP_USER=""), patch("smtplib.SMTP") as smtp:
            self.assertEqual(ack("email", admin).json()["status"], "sent")
            msg = smtp.return_value.send_message.call_args.args[0]
            self.assertEqual(ack("email", admin).status_code, 409)
            smtp.return_value.send_message.assert_called_once()
            saved = self.client.get("/registrations", headers=admin).json()["registrations"]
            self.assertEqual(saved[0]["emailStatus"], "sent")
            self.assertTrue(saved[0]["emailUpdatedAt"])
            self.assertNotIn("emailStatus", saved[1])
            self.assertNotIn("emailStatus", ack("status").json())
            self.assertEqual(msg["To"], "alice@example.com")
            self.assertEqual(next(msg.iter_attachments()).get_payload(decode=True), pdf)
        self.assertEqual(self.client.delete(path + "/" + result["ids"][0], headers=admin).status_code, 200)
        self.assertEqual(ack("download").status_code, 404)
        self.assertEqual(self.client.get(url, headers=admin).status_code, 200)
        rows = self.client.get("/registrations", headers=admin).json()["registrations"]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["fullName"], "Bob")
        self.assertEqual(rows[0]["paymentStatus"], "verified")
        self.assertEqual(self.client.delete(path + "/" + result["ids"][1], headers=admin).status_code, 200)
        self.assertEqual(self.client.get(url, headers=admin).status_code, 404)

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
