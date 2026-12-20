"""Run in a fresh process with python -m unittest test_checkout."""
import os
import unittest
from unittest.mock import patch
import time

os.environ.update(PAYMENT_MODE="demo", ADMIN_SECRET="test-only")
from fastapi.testclient import TestClient
from main import app
import accounts
import payments
from accounts import db


class CheckoutTests(unittest.TestCase):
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

    def test_independent_orders_and_documents(self):
        eid = self.draft()
        url = "enrollments/" + eid
        self.post(url + "/checkout", dict(amount=1), expected=409)
        order = self.post(url + "/checkout", dict(amount=5000))
        self.assertEqual(order, self.post(url + "/checkout", dict(amount=5000)))
        self.assertEqual(self.post(f"demo/{eid}/failed")["status"], "HELD")
        self.assertEqual(self.post(f"demo/{eid}/captured")["status"], "CONFIRMED")
        self.post("enrollments", dict(eventId="sql"), expected=409)
        other = self.draft("intro")
        self.assertEqual(self.post(f"enrollments/{other}/checkout", dict(amount=0))["status"], "CONFIRMED")
        self.assertEqual(db.orders.count_documents({}), 1)
        for kind in ("ticket", "receipt"):
            path = "/api/" + url + "/documents/" + kind
            self.assertEqual(self.client.get(path, headers=self.bob).status_code, 404)
            self.assertTrue(self.client.get(path, headers=self.alice).content.startswith(b"%PDF"))
        self.assertEqual(self.client.get("/api/me/enrollments").status_code, 401)
        self.assertEqual(self.client.post("/register/bulk").status_code, 404)

    def test_team_consent_and_report(self):
        bob = db.students.find_one({"email": "bob@example.com"})["_id"]
        eid = self.draft("code", members=[bob])
        checkout = f"enrollments/{eid}/checkout"
        self.post(checkout, dict(amount=10000), expected=409)
        self.post(f"enrollments/{eid}/accept", user=self.bob)
        self.post(checkout, dict(amount=10000), user=self.bob, expected=403)
        self.post(checkout, dict(amount=10000))
        self.post(f"demo/{eid}/captured")
        path = f"/api/enrollments/{eid}/documents/"
        self.assertEqual(self.client.get(path + "ticket", headers=self.bob).status_code, 200)
        self.assertEqual(self.client.get(path + "receipt", headers=self.bob).status_code, 403)
        report = self.client.get("/api/admin/payments", headers={"X-Admin-Secret":"test-only"}).json()
        self.assertEqual(sum(row["gross"] for row in report["events"]), 10000)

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
        self.post(f"enrollments/{eid}/checkout", dict(amount=2500), expected=409)
        self.post(f"enrollments/{eid}/cancel")
        eid = self.draft("workshop")
        self.assertEqual(self.post(f"enrollments/{eid}/checkout", dict(amount=0))["status"], "CONFIRMED")
        self.assertFalse(db.orders.find_one({}))

    def test_capacity_expiry_late_capture_and_refund(self):
        db.events.update_one({"_id":"sql"}, {"$set":{"capacity":1}})
        eid = self.draft()
        payment = self.post(f"enrollments/{eid}/checkout", dict(amount=5000))
        other = self.post("enrollments", dict(eventId="sql"), user=self.bob)["_id"]
        url = f"enrollments/{other}/checkout"
        self.post(url, dict(amount=5000), user=self.bob, expected=409)
        db.enrollments.update_one({"_id": eid}, {"$set": {"expires":time.time()-1}})
        payments.recover()
        self.post(url, dict(amount=5000), user=self.bob)
        order = db.orders.find_one({"_id":eid})
        result = dict(id="pay_123", order_id=payment["orderId"], amount=5000, currency="INR", status="captured")
        payments.record(order, result)
        payments.record(order, result)
        payments.record(order, dict(result, status="failed"))
        self.assertEqual(db.enrollments.find_one({"_id":eid})["status"], "REVIEW")
        payments.record(order, dict(result, status="refunded", amount_refunded=5000))
        self.assertEqual(db.enrollments.find_one({"_id":eid})["status"], "REFUNDED")
        self.assertEqual(db.events.find_one({"_id":"sql"})["used"], 1)

    def test_gateway_callbacks(self):
        import hashlib
        import hmac
        import json
        import razorpay
        eid = self.draft()
        client = razorpay.Client(auth=("rzp_test_example", "test_secret"))
        with patch.object(payments, "demo", False), patch.object(payments, "gateway", client), \
             patch.object(client.order, "create", return_value={"id":"order_123"}), \
             patch.object(client.payment, "fetch", return_value=dict(
                 id="pay_123", order_id="order_123", amount=5000, currency="INR", status="captured")), \
             patch.dict(os.environ, RAZORPAY_WEBHOOK_SECRET="webhook_test"):
            self.post(f"enrollments/{eid}/checkout", dict(amount=5000))
            body = dict(enrollmentId=eid, razorpay_order_id="order_123",
                        razorpay_payment_id="pay_123", razorpay_signature="invalid")
            self.post("payments/verify", body, expected=400)
            body["razorpay_signature"] = hmac.new(b"test_secret", b"order_123|pay_123", hashlib.sha256).hexdigest()
            self.assertEqual(self.post("payments/verify", body)["status"], "CONFIRMED")
            raw = json.dumps({"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_123"}}}}).encode()
            headers = {"X-Razorpay-Event-Id":"delivery", "X-Razorpay-Signature":"wrong"}
            hook = "/api/payments/webhook"
            self.assertEqual(self.client.post(hook, content=raw, headers=headers).status_code, 400)
            headers["X-Razorpay-Signature"] = hmac.new(b"webhook_test", raw, hashlib.sha256).hexdigest()
            for _ in range(2):
                self.assertEqual(self.client.post(hook, content=raw, headers=headers).status_code, 200)
                payments.recover()
            self.assertEqual(db.webhook_events.count_documents({"done":True}), 1)
            self.assertEqual(db.payments.count_documents({}), 1)
            self.assertEqual(db.events.find_one({"_id":"sql"})["used"], 1)
