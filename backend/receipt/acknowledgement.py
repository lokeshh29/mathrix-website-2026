"""Individual payment acknowledgements for verified bulk registrations."""
import io
import os
import smtplib
import ssl
import textwrap
from pathlib import Path
from email.message import EmailMessage
from email.headerregistry import Address

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch
from reportlab.pdfgen.canvas import Canvas

ASSETS = Path(__file__).resolve().parents[2] / "frontend" / "src" / "assets"

SCHEDULE = {
    "Brain to Byte": [
        "10:30 AM – 11:30 AM",
        "DOM LAB"
    ],
    "Math Wizz": [
        "R1: 10:30–11:30 AM | R2: 3:15–4:00 PM",
        "R1: Drawing Hall 30 | R2: TAG Auditorium"
    ],
    "Crime Mystery": [
        "10:30 AM – 11:30 AM",
        "Srinivasa Ramanujan Hall"
    ],
    "SQL – Query Quest": [
        "11:45 AM – 12:45 PM",
        "DOM LAB"
    ],
    "Potpourri": [
        "11:45 AM – 12:45 PM",
        "Drawing Hall 48"
    ],
    "Math Treasure Hunt": [
        "R1: 11:45–12:45 PM | R2: 2:00–3:00 PM",
        "Drawing Hall 30"
    ],
    "Magic Matix": [
        "11:45 AM – 12:45 PM",
        "Lecture Hall 1"
    ],
    "Fractal Factory": [
        "2:00 PM – 3:00 PM",
        "DOM LAB - EXT"
    ],
    "War of Wits (Shipwreck)": [
        "2:00 PM – 3:00 PM",
        "Lecture Hall 2"
    ],
    "Agentic AI Workshop": [
        "Jan 23, 2027",
        "RCC Lab, CEG, Anna University"
    ]
}

REPORTING = ("Report to TAG Auditorium, CEG, Anna University before 9:30 AM. "
             "Bring a printed acknowledgement and your college ID.")


def draw_panel(page, x, y, width, height, record, copy_type):
    """Draw one verified acknowledgement in a half-width tear-off panel."""
    margin = 0.2 * inch
    left, right = x + margin, x + width - margin
    center, top = x + width / 2, y + height
    logo_size = 0.6 * inch
    for filename, position in [("mathematics_colloquium_logo.jpeg", left),
                               ("logo.png", right - logo_size)]:
        logo = ASSETS / filename
        if logo.exists():
            page.drawImage(str(logo), position, top - 0.8 * inch,
                           width=logo_size, height=logo_size, mask="auto")

    header = top - 0.3 * inch
    page.setFont("Helvetica-Bold", 10)
    page.drawCentredString(center, header, "MATHEMATICS COLLOQUIUM")
    page.setFont("Helvetica-Bold", 8)
    page.drawCentredString(center, header - 0.15 * inch, "Department of Mathematics")
    page.drawCentredString(center, header - 0.30 * inch, "Anna University, Chennai - 600 025")
    page.drawCentredString(center, header - 0.45 * inch, "MATHRIX '27")
    page.setFont("Helvetica-Oblique", 7)
    page.drawCentredString(center, header - 0.60 * inch, f"({copy_type})")

    cursor = top - 1.2 * inch

    def draw(text, bold=False):
        nonlocal cursor
        font = "Helvetica-Bold" if bold else "Helvetica"
        size = min(8, (right - left) / max(1, page.stringWidth(text, font, 1)))
        page.setFont(font, size)
        page.drawString(left, cursor, text)
        cursor -= 11

    fee_label = f"Payment verified | Rs. {record['amount']}/-" if record["amount"] else "Registration verified | Free entry"
    draw(f"Mathrix '27 | {fee_label}", bold=True)
    for line in textwrap.wrap("From: " + record["fullName"], 54, max_lines=2, placeholder="..."):
        draw(line, bold=True)
    for line in textwrap.wrap(record["college"], 54, max_lines=2, placeholder="..."):
        draw(line)
    cursor -= 4
    for entry in record["schedule"]:
        date = "23 Jan" if entry["name"] == "Agentic AI Workshop" else "05 Feb"
        draw(f"{date}  {entry['name']}", bold=True)

    cursor = y + 67
    for line in textwrap.wrap(REPORTING, 54):
        draw(line)
    page.setFont("Helvetica-Bold", 8)
    page.drawString(left, y + 21, f"MID: {record['mathrixId']}")
    page.drawRightString(right, y + 21, "Treasurer")
    page.setFont("Helvetica", 7)
    page.drawString(left, y + 10, "Verified: " + record["verifiedAt"][:10])


def render(record):
    """Print three equal office/student pairs on a single A4 sheet."""
    output = io.BytesIO()
    page = Canvas(output, pagesize=A4, invariant=1)
    page.setTitle("Mathrix 2027 - Registration acknowledgement")
    width, height = A4
    row_height = height / 3
    page.setLineWidth(0.5)
    page.setDash(3, 3)
    for row in range(3):
        y = (2 - row) * row_height
        draw_panel(page, 0, y, width / 2, row_height, record, "Office Copy")
        draw_panel(page, width / 2, y, width / 2, row_height, record, "Student Copy")
        page.line(width / 2, y, width / 2, y + row_height)
        if row < 2:
            page.line(0, y, width, y)
    page.save()
    return output.getvalue()


class DeliveryUnknown(Exception):
    """The connection closed before we could confirm SMTP acceptance."""


def send(record, recipient, demo):
    address = Address(addr_spec=recipient.strip())
    if not address.domain or not address.username:
        raise ValueError("Invalid address")
    msg = EmailMessage()
    msg["To"] = address
    msg["Subject"] = "Mathrix 2027 | Registration confirmed"
    mid = record["mathrixId"]
    msg.set_content(f'Hello {record["fullName"]},\n\nYour Mathrix registration is confirmed. '
                    f'Your MID is {mid}. Keep it private. Your acknowledgement is attached. '
                    'You can also download it from the registration page using your MID.\n\n'
                    + REPORTING + '\n\nMathematics Colloquium, CEG')
    msg.add_attachment(render(record), maintype="application", subtype="pdf",
                       filename=f"Mathrix_Acknowledgement_{mid}.pdf")
    if demo:
        return {"status": "preview", "body": msg.get_body().get_content()}
    msg["From"] = os.environ["SMTP_FROM"]
    smtp = smtplib.SMTP(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "587")), timeout=12)
    try:
        smtp.starttls(context=ssl.create_default_context())
        if os.getenv("SMTP_USER"):
            smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        try:
            smtp.send_message(msg)
        except smtplib.SMTPResponseException:
            raise  # Explicit rejection, safe to retry.
        except (smtplib.SMTPServerDisconnected, TimeoutError, ConnectionError) as exc:
            raise DeliveryUnknown() from exc
    finally:
        # A failed QUIT must not turn an accepted email into a retry.
        try:
            smtp.quit()
        except OSError:
            smtp.close()
    return {"status": "sent"}
