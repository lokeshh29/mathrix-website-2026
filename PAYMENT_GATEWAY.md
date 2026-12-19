# Mathrix event payments

Students register once, receive a unique Mathrix ID (MID), then choose events. Each paid event has its own Razorpay checkout, enrollment, and receipt. A failed payment for one event leaves the student's MID and other tickets intact.

## Run the local demo without a merchant account

Use two PowerShell terminals starting in the repository root. Use only fictional student data. Demo mode exposes the sign-in code in the browser, runs on one process, keeps records in memory, and loses them on restart. Never deploy demo mode publicly.

**Terminal 1 — API**

```powershell
Set-Location backend
# Create the environment if needed with python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:PAYMENT_MODE = "demo"
$env:ADMIN_SECRET = "local-demo-only"
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — website**

```powershell
Set-Location frontend
npm.cmd ci
$env:VITE_API_URL = "http://127.0.0.1:8000"
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

1. Open [Register](http://127.0.0.1:5173/register), enter a sample email, copy the six-digit demo code, and complete the profile. Returning users can sign in with another code for the same email.
2. Choose **Explore events → SQL – Query Quest → Participate → Review enrollment → Pay**. Simulate failure, retry, simulate success, and download a ticket and receipt. No money moves.
3. Open a private browser window with a different email. Invite its MID to Code Matrix from the first account. Accept in the second account's My Events page. Only the leader can pay. Both members receive tickets.
4. Open [Admin](http://127.0.0.1:5173/admin) with the local secret and select **Event payments**. Review totals, verify student eligibility, or publish a new event. Prices use paise, deadlines use Unix seconds, and capacity counts entries. For flat team pricing, the highest applicable member fee applies. Per-person pricing sums all member fees.
5. From `backend`, run `.\venv\Scripts\python.exe -m unittest test_checkout`. Tests exercise the SDK's signature checks with mocked provider responses. Real MongoDB transactions, SMTP delivery, and Razorpay callbacks require staging validation.

## Environment and rollout

| Backend setting | Behavior |
| --- | --- |
| `PAYMENT_MODE=disabled` (default) | New account and checkout endpoints return 503. Legacy registration writes remain retired |
| `PAYMENT_MODE=demo` | Local simulator, sample events, temporary data, no provider calls |
| `PAYMENT_MODE=test` | Razorpay test keys, persistent `mathrix_test` database and email OTP |
| `PAYMENT_MODE=live` | Razorpay live keys and separate `mathrix_live` database |
| `PAUSE_CHECKOUT=1` | Pause new checkouts while keeping sign-in, recovery, and webhook delivery active |

For test and live modes set `MONGO_URI` for a transaction-capable replica set, `ADMIN_SECRET`, `SMTP_HOST`, `SMTP_FROM`, and the three Razorpay values below. SMTP uses STARTTLS and defaults to port 587. Set `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASSWORD` as appropriate. Use deployment secrets. Set the frontend `VITE_API_URL` to the API origin. Restart after configuration changes.

Configure the merchant dashboard for automatic capture and use the public HTTPS webhook URL below. Test and live catalogs start empty. Publish approved events through Admin. Use a new slug for each edition. The current MID prefix is MX27. The app uses a fixed participant count per entry and a 10-minute hold. Separate workshops can be published as individual events.

The API checks pending payments every 15 seconds. Review late captures and extra payments under Event payments. Initiate approved refunds through Razorpay. Full refunds release the entry and disable ticket downloads. The application records refunds through webhooks. It does not initiate them.

Legacy registrations remain in `mathrix_db`. In live mode a verified account can download archived tickets with an exact matching email. Reconcile previous payments manually before reopening an existing event. There is no automatic payment migration. Admin access requires an explicit secret and uses the `X-Admin-Secret` header.

## Student journey

1. Register with contact and college details. Verify the account and issue the MID before asking for payment.
2. Browse events. Show the fee, whether it applies per person or per team, available places, and registration deadline.
3. Select **Participate**. For a team, invite members by MID and collect their acceptance. Show the final roster and total before checkout.
4. Pay for this event using Razorpay Standard Checkout. For a zero-fee enrollment, skip Razorpay and apply the same eligibility and capacity checks.
5. Show **Verifying payment** until the backend confirms enrollment. If the browser closes, the student can return to **My Events** to check progress.
6. Issue each participant a ticket for that event. Give the payer one receipt for the actual amount collected. Return to the catalog to join another event.

For example, a student with MID `MX270001` pays ₹50 for SQL and later pays ₹200 as the IPL Auction team leader. These are two enrollments and two orders. If the second payment fails, the SQL ticket remains valid. Both prices are examples.

### Decisions for organizers

| Decision | Proposed default |
| --- | --- |
| Account registration and sign-in | Free registration, verified email and email OTP sign-in |
| CEG eligibility | Configure free, discounted, or full fees per event. Verify eligibility before applying concessions |
| Team pricing | One leader pays the team total. Configure a flat team fee or sum of member fees |
| Mixed-college teams | Define eligibility and discounts explicitly before enabling concessions |
| Capacity | Count teams or participants per event. Start with a 10-minute checkout hold |
| Late payments and refunds | Confirm if capacity remains. Otherwise route to organizer review for refund |

Set the edition, fee schedule, deadlines, cancellation policy, and settlement account before opening paid enrollment. Existing ₹100 registration pricing does not define new event prices.

## 1. Separate accounts from enrollments

| Current code | Change |
| --- | --- |
| [Register.jsx](frontend/src/pages/Register.jsx) | Remove event selection, static QR, transaction ID, screenshot, and bulk checkout. Display the MID after account verification |
| [Events.jsx](frontend/src/pages/Events.jsx) and [App.jsx](frontend/src/App.jsx) | Replace the generic registration link with an event-specific route. Preserve the selected event through sign-in. Add My Events and payment status routes |
| [main.py](backend/main.py) | Register FastAPI routers for accounts, events, enrollments, and payments. Retire legacy enrollment writes through both `/register` and `/register/bulk` at cutover |
| [db_service.py](backend/utils/db_service.py) | Add collections, unique indexes, atomic capacity checks, and enrollment transitions |
| [Receipt generator](backend/receipt/generator.py) and [ticket service](backend/utils/pdf_service.py) | Replace hardcoded ₹0/₹100 and edition text with the stored event, edition, payment, and attendee details |
| [Admin.jsx](frontend/src/pages/Admin.jsx) | Show confirmed rosters, captured amounts, refunds, and unresolved payments by event |

Use a database uniqueness constraint when issuing MIDs. A MID is public and cannot authenticate a student. Use a verified session, rate-limit OTP attempts, and require organizer permissions for admin actions. Restrict existing ticket search, ticket downloads, and receipts to authorized users. Team invitations should expose only the information needed to confirm membership.

## 2. Store one enrollment per event entry

Use integer paise throughout the API and database. Format rupees in the UI. Keep a snapshot of the final price and roster so later changes to an event cannot alter an existing order.

| MongoDB collection | Required data and constraints |
| --- | --- |
| `students` | Unique MID, verified email, profile, verified college eligibility. Enforce one account per normalized email within the chosen edition scope |
| `events` | Unique edition and event ID pair, name, registration window, fee rules, min/max team size, capacity unit and limit |
| `enrollments` | Enrollment ID, edition, event ID, leader MID, member MIDs including leader, price snapshot, status, hold expiry, confirmed payment ID if paid |
| `orders` | Local checkout ID, enrollment ID, payer MID, amount, INR, mode, provider order ID and state. Enforce uniqueness on assigned provider order IDs |
| `payments` | Unique Razorpay payment ID, order ID, amount, currency, provider status, captured time, refunded amount. Keep separate attempts for one order |
| `webhook_events` | Unique Razorpay event ID, processing state, received time and retry details |

Use a unique partial multikey index on edition, event ID, and member MIDs for active enrollments. Reject repeated MIDs within a roster separately. Reserve capacity and activate the roster in one MongoDB transaction on a transaction-capable deployment. A conditional update must ensure held plus confirmed places never exceed capacity. Avoid holding a database transaction open during Razorpay calls.

| Enrollment state | Meaning |
| --- | --- |
| `DRAFT` | Waiting for team acceptance or final review |
| `HELD` | Capacity reserved, checkout available |
| `CONFIRMED` | Verified capture or approved zero-fee entry. Tickets available |
| `EXPIRED` | Hold released without confirmation |
| `REVIEW` | Money received but automatic confirmation unsafe. Block additional payment while resolving |
| `CANCELLED` | Entry cancelled according to organizer policy |

A failed payment attempt can leave the enrollment held for retry. Refund status belongs to the payment record. A partial refund should not automatically cancel every team ticket.

## 3. Configure Razorpay

1. Create a merchant account under the authorized organization. Confirm settlement details and complete live activation before accepting real payments.
2. Start in Test Mode. Add the Python `razorpay` SDK to [requirements.txt](backend/requirements.txt), which [Render](backend/render.yaml) installs at build time. Load the official checkout script from `https://checkout.razorpay.com/v1/checkout.js` on the payment screen.
3. Configure backend secrets in the deployment environment. Keep separate test and live values. Never put secrets in a Vite environment variable, repository, or logs.

```dotenv
RAZORPAY_KEY_ID=rzp_test_replace_me
RAZORPAY_KEY_SECRET=replace_me
RAZORPAY_WEBHOOK_SECRET=replace_me_separately
```

4. Configure automatic capture. Register the public HTTPS webhook path `/api/payments/webhook` in the matching Razorpay mode. Subscribe to `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`.
5. Keep the existing frontend `VITE_API_URL` as the backend base URL. Return only the public key ID and checkout details to the browser.

## 4. Implement the API

All student operations derive the acting MID from the session. Verify access to each enrollment. The webhook authenticates with its provider signature.

| Method and path | Behavior |
| --- | --- |
| `GET /api/events` | Return published events, prices, team rules, and availability |
| `POST /api/enrollments` | Create a draft for one event. Accept event ID and optional team name and invited MIDs |
| `POST /api/enrollments/{id}/accept` | Record the signed-in invitee's consent |
| `POST /api/enrollments/{id}/checkout` | Validate roster, eligibility, price and capacity. Reserve places and create or reuse an order, or confirm a free entry |
| `POST /api/payments/verify` | Verify checkout response against the saved order and reconcile with Razorpay |
| `POST /api/payments/webhook` | Authenticate and durably record provider events for processing |
| `GET /api/me/enrollments` | Return the student's entries, statuses, and permitted ticket and receipt links |
| `GET /api/enrollments/{id}` | Return current enrollment status for polling or recovery after refresh |

### Create the order

Use the enrollment ID as the stable checkout key. Post the displayed amount in paise as `{"amount":20000}`. The server recomputes it from the accepted roster and fee rules. If pricing changed, cancel the draft and review a new one.

Create a local checkout record before calling Razorpay Orders. Use a unique local checkout reference as the Razorpay receipt. Save the returned order ID before opening checkout. If order creation times out, reconcile the uncertain request before creating another order.

Example paid checkout response for a ₹200 team entry

```json
{
  "enrollmentId": "ENR000123",
  "status": "HELD",
  "keyId": "rzp_test_example",
  "orderId": "order_example",
  "amount": 20000,
  "currency": "INR",
  "eventName": "IPL Auction"
}
```

Pass `keyId` as `key` and `orderId` as `order_id` to Standard Checkout. Include the amount, currency, event name, and payer contact details. If the student dismisses checkout, fetch the current status before offering a retry.

### Verify and confirm

1. Send the enrollment ID and Razorpay's `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to the verification endpoint.
2. Look up the order saved for this payer and enrollment. Reject mismatches. Use the Python SDK's `verify_payment_signature` with the **server-stored order ID**.
3. Fetch the payment from Razorpay. Match the order ID, amount, INR currency, and `captured` status. An authorized payment alone cannot unlock tickets.
4. Run one shared confirmation routine for API verification, webhook delivery, and scheduled reconciliation. In a transaction, record the capture, convert the hold to confirmed capacity, and mark the enrollment confirmed exactly once.
5. Generate tickets keyed by enrollment and MID, and a receipt keyed by payment ID. Retry document delivery independently if it fails. Never charge again to regenerate a ticket.

### Recover interrupted payments

- Verify `X-Razorpay-Signature` against the **raw request body** using the webhook secret before parsing JSON. Deduplicate on `x-razorpay-event-id`. Acknowledge only after durable storage. Retry unfinished work even when a delivery is repeated.
- A callback and a webhook can arrive together or out of order. Repeated success must return the same enrollment. A late failed attempt must never reverse a confirmed capture.
- Run a scheduled reconciliation job for unresolved orders and expired holds. Check provider status before releasing capacity. For late captures, recheck capacity and roster uniqueness atomically. If unavailable, record the payment for review and notify organizers.
- If two distinct payments are captured for one enrollment, retain both records, issue tickets once, and flag the excess payment for refund review.
- Report gross receipts by distinct captured payment ID, then subtract processed refunds. Do not multiply team revenue by participant count.

## 5. Test and release

| Test in Razorpay Test Mode or staging | Expected result |
| --- | --- |
| Register once, join two paid events | One MID, two separate orders, two independent tickets and receipts |
| Join a free event | Confirmed entry without a Razorpay order |
| Pay for a team | All accepted members receive tickets. Revenue counts once |
| Submit duplicate members or join a second team for the same event | Rejected before payment |
| Change client amount, submit an invalid signature, or reuse another order | No unauthorized confirmation |
| Double-click checkout or retry after a failed attempt | One active enrollment and no duplicate charge request |
| Close browser after payment, replay webhook, or deliver failure after capture | One confirmed enrollment recoverable from My Events |
| Two teams compete for the final place | Only one hold succeeds |
| Payment arrives after capacity is exhausted | Review case created and no overselling |
| Request another student's ticket using only an MID | Access denied |
| Process a refund | Payment history and event totals reflect the refund exactly once |

### Cutover checklist

- [ ] Confirm event fees, CEG rules, team policies, deadlines, and refund handling with organizers.
- [ ] Back up existing registrations. Audit duplicate MIDs and emails before creating unique indexes. Preserve old ticket access through authenticated ownership checks.
- [ ] Reconcile existing screenshot payments manually. Do not label historical entries as Razorpay captures or charge previously paid participants again.
- [ ] Deploy backend, indexes, reconciliation worker, and frontend together behind an enrollment feature flag. Disable legacy registration bypasses.
- [ ] Verify test-mode callbacks, webhook delivery, mobile checkout, ticket downloads, and admin totals.
- [ ] Configure live keys, live webhook secret, capture settings, and approved settlement account. Run an authorized small live payment and reconcile it before general release.
- [ ] If checkout must be paused, disable new orders while keeping webhooks, reconciliation, and existing tickets available.

## Razorpay references

- [Standard Checkout, order creation, and payment verification](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)
- [Webhook delivery and API verification](https://razorpay.com/docs/webhooks/)
- [Webhook signature validation and duplicate handling](https://razorpay.com/docs/webhooks/validate-test/)
