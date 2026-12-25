import Dropdown from '../components/Dropdown'
import { useChangeMotion, useTabHighlight } from '../components/useChangeMotion'
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Plus, Trash2, CheckCircle, Download, MapPin } from 'lucide-react'
import { eventFees, workshopFee } from '../fees'
import PaymentStep from '../components/PaymentStep'
import { apiBase } from '../api'
import colloquiumLogo from '../assets/mathematics_colloquium_logo.jpeg'
import mathrixLogo from '../assets/logo.png'
import './register.css'

const slots = [
    ['10:30 AM', ['Brain to Byte', 'Math Wizz', 'Crime Mystery']],
    ['11:45 AM', ['SQL – Query Quest', 'Potpourri', 'Math Treasure Hunt', 'Magic Matix']],
    ['2:00 PM', ['Fractal Factory', 'War of Wits (Shipwreck)']],
]
const workshop = 'Agentic AI Workshop'
const fields = [
    ['fullName', 'Full name', 'John Doe'],
    ['phone', 'Phone', '98765 43210', 'tel'],
    ['email', 'Email', 'john@example.com', 'email'],
    ['year', 'Year', 'Select year'],
    ['course', 'Course', 'B.E. / B.Tech / B. Sc. / M.Sc.'],
    ['specialization', 'Specialization', 'e.g. Computer Science'],
    ['college', 'College name', 'Enter your college name'],
    ['foodPreference', 'Food preference', 'Select meal'],
]
const options = { year: ['1', '2', '3', '4', '5'], foodPreference: ['Veg', 'Non-Veg'] }

const EVENT_DETAILS_META = {
    'Brain to Byte': { time: '10:30 AM – 11:30 AM', venue: 'DOM LAB' },
    'Math Wizz': { time: 'R1: 10:30–11:30 AM | R2: 3:15–4:00 PM', venue: 'R1: Drawing Hall 30 | R2: Vivekananda Auditorium' },
    'Crime Mystery': { time: '10:30 AM – 11:30 AM', venue: 'Srinivasa Ramanujan Hall' },
    'SQL – Query Quest': { time: '11:45 AM – 12:45 PM', venue: 'DOM LAB' },
    'Potpourri': { time: '11:45 AM – 12:45 PM', venue: 'Drawing Hall 48' },
    'Math Treasure Hunt': { time: 'R1: 11:45–12:45 PM | R2: 2:00–3:00 PM', venue: 'Drawing Hall 30' },
    'Magic Matix': { time: '11:45 AM – 12:45 PM', venue: 'Lecture Hall 1' },
    'Fractal Factory': { time: '2:00 PM – 3:00 PM', venue: 'DOM LAB - EXT' },
    'War of Wits (Shipwreck)': { time: '2:00 PM – 3:00 PM', venue: 'Lecture Hall 2' },
    'Agentic AI Workshop': { time: 'Jan 23, 2027', venue: 'RCC Lab, CEG, Anna University' },
}

const TEAM_RULES = {
    'Brain to Byte': { min: 2, max: 2, label: 'exactly 2 members' },
    'Math Wizz': { min: 3, max: 3, label: 'exactly 3 members' },
    'Crime Mystery': { min: 2, max: 3, label: '2–3 members' },
    'SQL – Query Quest': { individual: true, label: 'Individual' },
    'Potpourri': { min: 3, max: 3, label: 'exactly 3 members' },
    'Math Treasure Hunt': { min: 3, max: 3, label: 'exactly 3 members' },
    'Magic Matix': { min: 2, max: 2, label: 'exactly 2 members' },
    'Fractal Factory': { min: 2, max: 3, label: '2–3 members' },
    'War of Wits (Shipwreck)': { individual: true, label: 'Individual' },
};


function newAttendee() {
    return { ...Object.fromEntries(fields.map(([key]) => [key, ''])), events: [], workshops: [] }
}

function Guidelines({ onContinue }) {
    const panel = useRef(null)
    const [reachedEnd, setReachedEnd] = useState(false)
    const [agreed, setAgreed] = useState(false)

    useEffect(() => {
        const node = panel.current
        function checkEnd() {
            setReachedEnd(node.scrollHeight - node.clientHeight - node.scrollTop <= 2)
        }
        const observer = new ResizeObserver(checkEnd)
        observer.observe(node)
        observer.observe(node.firstElementChild)
        node.addEventListener('scroll', checkEnd)
        return () => {
            observer.disconnect()
            node.removeEventListener('scroll', checkEnd)
        }
    }, [])

    return <section className="signup-guide">
        <div className="signup-sheet">
            <div className="signup-rules" ref={panel} data-end={reachedEnd} role="region" aria-label="Registration guidelines" tabIndex={0}>
                <div>
                    <section>
                        <h2>Symposium events <time dateTime="2027-02-05">5 February 2027</time></h2>
                        <div>
                            <p>Choose up to three events, one per time slot. One fee covers all your events.</p>
                            <dl className="signup-fees">
                                <div><dt>CEG students</dt><dd>₹{eventFees.ceg}</dd></div>
                                <div><dt>Other colleges</dt><dd>₹{eventFees.other}</dd></div>
                            </dl>
                            <p>CEG students must bring their college ID.</p>
                        </div>
                    </section>
                    <section>
                        <h2>Agentic AI Workshop <time dateTime="2027-01-23">23 January 2027</time></h2>
                        <p>Attend on its own or alongside the symposium for <strong>₹{workshopFee} per person</strong>.</p>
                    </section>
                    <section>
                        <h2>Teams &amp; timing</h2>
                        <div>
                            <p>Register up to three people from the same college category. Select the same team event for each teammate and check the required team size.</p>
                            <p>If you qualify for Math Treasure Hunt round 2, you can’t attend another 2 PM event.</p>
                        </div>
                    </section>
                    <section>
                        <h2>Payment &amp; confirmation</h2>
                        <div>
                            <p>Check the recipient and group total, then pay once by UPI. <strong>Fees are non-refundable.</strong></p>
                            <p>Enter your 12-digit UPI Reference Number. Keep your receipt and Mathrix IDs until the organizers confirm your payment.</p>
                        </div>
                    </section>
                </div>
            </div>
            <div className="signup-consent">
                <div aria-live="polite">
                    {reachedEnd || agreed ?
                        <label><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /> I have read and agree to the guidelines</label>
                        : <span><ArrowDown size={16} /> Scroll to read all guidelines</span>}
                </div>
                <button className="signup-action" disabled={!agreed} onClick={onContinue}>Continue <ArrowRight size={17} /></button>
            </div>
        </div>
    </section>
}

export default function Register() {
    const [attendees, setAttendees] = useState([newAttendee()])
    const [active, setActive] = useState(0)
    const [collegeType, setCollegeType] = useState('other')
    const [status, setStatus] = useState('guidelines')
    const [message, setMessage] = useState('')
    const [receipt, setReceipt] = useState(null)
    const [closedEvents, setClosedEvents] = useState([])
    const attendeeTabs = useTabHighlight(status + active)
    const collegeTabs = useTabHighlight(status + collegeType)
    const stepMotion = useChangeMotion(status)
    const personMotion = useChangeMotion(active + ':' + collegeType + ':' + attendees.length)
    const reviewing = status === 'payment'
    const ceg = collegeType === 'ceg'
    const person = attendees[active]
    const fee = eventFees[collegeType]
    const counts = new Map()
    for (const attendee of attendees) {
        for (const name of attendee.events) counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    const incompleteTeams = [...counts].filter(([name, count]) => {
        const rule = TEAM_RULES[name]
        return !rule.individual && count < rule.min
    })
    const total = attendees.reduce((sum, a) =>
        sum + (a.events.length ? fee : 0) + (a.workshops.length ? workshopFee : 0), 0)

    useEffect(() => {
        if (status !== 'editing') return;
        const controller = new AbortController();
        const fetchAvailability = async () => {
            try {
                const response = await fetch(
                    `${apiBase}/events/availability?college=${collegeType}`, { signal: controller.signal }
                );
                if (response.ok) {
                    const data = await response.json();
                    const fullEvents = Object.keys(data).filter((evt) => data[evt].isFull);
                    setClosedEvents(old => old.length === fullEvents.length && old.every(ev => fullEvents.includes(ev)) ? old : fullEvents);
                }
            } catch (error) {
                if (!controller.signal.aborted) console.error('Failed to fetch availability', error);
            }
        };

        fetchAvailability();
        const interval = setInterval(fetchAvailability, 30000);
        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, [collegeType, status]);


    function update(changes) {
        setMessage('')
        setAttendees(attendees.map((a, index) => index === active ? { ...a, ...changes } : a))
    }

    function selectEvent(names, value) {
        const events = person.events.filter(name => !names.includes(name))
        if (value) events.push(value)
        update({ events })
    }

    function submit(e) {
        e.preventDefault()
        if (incompleteTeams.length) return
        for (const [index, a] of attendees.entries()) {
            const email = document.createElement('input')
            email.type = 'email'
            email.value = a.email
            if (!email.validity.valid) {
                setActive(index)
                setMessage('Enter a valid email address.')
                return
            }
            const missing = fields.find(([key]) =>
                !(ceg && ['college', 'foodPreference'].includes(key)) && !a[key].trim())
            if (missing || (!a.events.length && !a.workshops.length)) {
                setActive(index)
                setMessage(missing ? 'Complete the attendee details.' : 'Choose an event or the workshop.')
                return
            }
            for (const name of a.events) {
                const rule = TEAM_RULES[name]
                if (closedEvents.includes(name) || (!rule.individual && counts.get(name) > rule.max)) {
                    setActive(index)
                    setMessage(closedEvents.includes(name) ? name + ' is full.' : name + ' needs ' + rule.label + '. Select it for each teammate.')
                    return
                }
            }
        }
        setMessage('')
        setStatus('payment')
    }

    const registrations = attendees.map(a => ({
        ...a, fullName: a.fullName.trim(), email: a.email.trim(),
        ...(ceg && { college: 'CEG, Anna University', foodPreference: undefined }),
    }))
    const conflict = person.events.includes('Math Treasure Hunt') && slots[2][1].some(name => person.events.includes(name))

    async function loadLogoDataUrl(src) {
        return new Promise((resolve) => {
            const img = new Image()
            img.crossOrigin = 'anonymous'
            img.onload = () => {
                const canvas = document.createElement('canvas')
                canvas.width = img.naturalWidth
                canvas.height = img.naturalHeight
                canvas.getContext('2d').drawImage(img, 0, 0)
                resolve(canvas.toDataURL('image/png'))
            }
            img.onerror = () => resolve(null)
            img.src = src
        })
    }

    async function downloadAcknowledgement(targetReceipt = receipt) {
        if (!targetReceipt) return
        const { default: jsPDF } = await import('jspdf')
        const { default: autoTable } = await import('jspdf-autotable')
        const doc = new jsPDF({ orientation: 'landscape', format: 'a5' })
        const [leftLogo, rightLogo] = await Promise.all([
            loadLogoDataUrl(colloquiumLogo),
            loadLogoDataUrl(mathrixLogo),
        ])

        if (leftLogo) doc.addImage(leftLogo, 'PNG', 12, 8, 16, 16)
        if (rightLogo) doc.addImage(rightLogo, 'PNG', 182, 8, 16, 16)

        doc.setFontSize(12)
        doc.setFont(undefined, 'bold')
        doc.text('MATHEMATICS COLLOQUIUM', 105, 13, { align: 'center' })
        doc.setFontSize(9)
        doc.text('Department of Mathematics · Anna University, Chennai - 600 025', 105, 18, { align: 'center' })
        doc.setFontSize(10.5)
        doc.text("MATHRIX '27 - Registration Acknowledgement", 105, 24, { align: 'center' })

        doc.setFont(undefined, 'normal')
        doc.setFontSize(7.5)
        doc.setTextColor(90)
        doc.text(`Issued: ${new Date().toLocaleString()}`, 105, 29, { align: 'center' })

        doc.setFillColor(240, 248, 225)
        doc.rect(12, 32, 186, 13, 'F')
        doc.setFontSize(8.5)
        doc.setFont(undefined, 'bold')
        doc.setTextColor(20, 60, 20)
        doc.text('REPORTING: Please report first at Vivekananda Auditorium, CEG, Anna University before 9:30 AM.', 105, 37.5, { align: 'center' })
        doc.setFontSize(8)
        doc.text('Please come with the hard copy of this receipt along with your College ID card.', 105, 42.5, { align: 'center' })

        doc.setFont(undefined, 'normal')
        doc.setTextColor(30)
        doc.setFontSize(9.5)
        doc.text(`Total Paid: Rs. ${targetReceipt.amountDue}`, 12, 51)
        doc.text(`UPI Reference Number: ${targetReceipt.transactionId}`, 198, 51, { align: 'right' })

        const evRate = eventFees[collegeType]
        const hasAnyWorkshop = attendees.some(p => p.workshops.length > 0)
        const rows = []
        attendees.forEach((person, i) => {
            const mid = targetReceipt.ids[i] || '-'
            const hasEvents = person.events.length > 0
            const hasWorkshop = person.workshops.length > 0
            const feeParts = []
            if (hasEvents) feeParts.push(`Events: Rs.${evRate}`)
            if (hasWorkshop) feeParts.push(`Workshop: Rs.${workshopFee}`)
            const personFeeLabel = feeParts.join(' + ')
            const foodLabel = person.foodPreference ? `\nFood: ${person.foodPreference}` : ''

            const items = [
                ...person.events.map(name => ({ name, fee: `Rs. ${evRate} (All Events)` })),
                ...person.workshops.map(name => ({ name, fee: `Rs. ${workshopFee}` })),
            ]
            items.forEach((entry, idx) => {
                const meta = EVENT_DETAILS_META[entry.name] || { time: 'TBA', venue: 'TBA' }
                rows.push([
                    idx === 0 ? `${person.fullName}\nMID: ${mid}\n(${personFeeLabel})${foodLabel}` : '',
                    entry.name,
                    meta.time,
                    meta.venue,
                    idx === 0 || entry.name === workshop ? entry.fee : 'Included',
                ])
            })
        })

        autoTable(doc, {
            head: [['Participant & MID', 'Event / Workshop', 'Timing', 'Venue', 'Fee']],
            body: rows,
            startY: 55,
            margin: { left: 12, right: 12 },
            styles: { fontSize: 7.5, cellPadding: 2 },
            headStyles: { fillColor: [40, 53, 27], textColor: 255 },
        })

        let endY = (doc.lastAutoTable?.finalY || 110) + 6
        if (hasAnyWorkshop) {
            doc.setFontSize(8)
            doc.setFont(undefined, 'bold')
            doc.setTextColor(80, 50, 0)
            doc.text('Workshop Note: Lunch/food will not be provided during the workshop (Jan 23); tea and snacks will be provided.', 12, endY)
            endY += 5
        }
        doc.setFont(undefined, 'normal')
        doc.setFontSize(8)
        doc.setTextColor(90)
        doc.text('Helpdesk: mathrix.ceg@gmail.com', 12, endY)

        // Append individual receipt pages (Page 2..N: one full-width A5 landscape receipt per participant)
        attendees.forEach((person, i) => {
            doc.addPage('a5', 'landscape')
            const mid = targetReceipt.ids[i] || '-'
            const personAmount = (person.events.length ? evRate : 0) + (person.workshops.length ? workshopFee : 0)
            const pad = 16
            const pageW = 210
            const cx = pageW / 2

            // Subtle outer receipt border
            doc.setDrawColor(210)
            doc.rect(8, 8, pageW - 16, 132)

            if (leftLogo) doc.addImage(leftLogo, 'PNG', pad, 13, 20, 20)
            if (rightLogo) doc.addImage(rightLogo, 'PNG', pageW - pad - 20, 13, 20, 20)

            doc.setTextColor(20)
            doc.setFont(undefined, 'bold')
            doc.setFontSize(14)
            doc.text('MATHEMATICS COLLOQUIUM', cx, 18, { align: 'center' })
            doc.setFontSize(10.5)
            doc.text('Department of Mathematics · Anna University, Chennai - 600 025', cx, 24, { align: 'center' })
            doc.setFontSize(12)
            doc.text("MATHRIX '27 — Payment Receipt", cx, 31, { align: 'center' })

            doc.setDrawColor(200)
            doc.line(pad, 38, pageW - pad, 38)

            let cy = 52
            const maxW = pageW - 2 * pad
            doc.setFont(undefined, 'normal')
            doc.setFontSize(12)
            doc.setTextColor(30)
            doc.text(`Received with thanks a sum of Rupees ${personAmount}/-`, pad, cy)
            cy += 11

            doc.setFont(undefined, 'bold')
            doc.setFontSize(13)
            doc.text(`from ${person.fullName},`, pad, cy)
            cy += 9

            doc.setFont(undefined, 'normal')
            doc.setFontSize(11.5)
            const collegeLines = doc.splitTextToSize(`${person.college},`, maxW)
            doc.text(collegeLines, pad, cy)
            cy += collegeLines.length * 6.5 + 4

            const chosen = [...person.events, ...person.workshops].join(', ')
            const purposeLines = doc.splitTextToSize(
                `towards Registration fee for Mathrix '27 (${chosen}).`,
                maxW
            )
            doc.text(purposeLines, pad, cy)

            const footerY = 122
            doc.setFontSize(9.5)
            doc.setTextColor(70)
            doc.text(`MID: ${mid}`, pad, footerY)
            doc.text(`UPI Ref: ${targetReceipt.transactionId}`, pad, footerY + 5.5)
            doc.text(`Date: ${new Date().toLocaleDateString()}`, pad, footerY + 11)

            doc.setFont(undefined, 'bold')
            doc.setFontSize(10)
            doc.setTextColor(20)
            doc.text("Mathrix '27 Organizing Committee", pageW - pad, footerY + 5, { align: 'right' })
            doc.setFont(undefined, 'italic')
            doc.setFontSize(7.5)
            doc.setTextColor(100)
            doc.text('System-generated receipt · No signature required', pageW - pad, footerY + 10, { align: 'right' })
        })

        doc.save(`Mathrix_Acknowledgement_${targetReceipt.transactionId}.pdf`)
    }

    return <div className="signup">
        {!receipt && <header className="signup-heading">
            <h1>Event <em>registration</em></h1>
            <ol aria-label="Registration progress">
                {['Guidelines', 'Attendees', 'Payment'].map((label, index) =>
                    <li key={label} aria-current={index === (reviewing ? 2 : status === 'editing' ? 1 : 0) ? 'step' : undefined}>
                        {label}
                    </li>)}
            </ol>
        </header>}
        <div ref={stepMotion}>
            {status === 'guidelines' ? <Guidelines onContinue={() => setStatus('editing')} /> :
                receipt ? <section className="signup-done max-w-3xl mx-auto text-left space-y-6">
                    <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                        <img src={colloquiumLogo} alt="Mathematics Colloquium" className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-contain bg-white p-1" />
                        <div className="text-center">
                            <div className="text-xs font-bold uppercase tracking-widest text-[#C4E875]">Mathematics Colloquium</div>
                            <div className="text-[11px] text-gray-400">Department of Mathematics · CEG, Anna University</div>
                            <h1 className="mt-1">Registration <em>Acknowledgement</em></h1>
                        </div>
                        <img src={mathrixLogo} alt="Mathrix 2027" className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-contain bg-white/5 p-1" />
                    </div>

                    <div className="text-center space-y-1">
                        <p className="text-gray-300 text-sm">
                            Paid Amount: <strong className="text-[#A6D936]">₹{receipt.amountDue}</strong> · UPI Ref:{' '}
                            <strong className="font-mono text-white">{receipt.transactionId}</strong>
                        </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[#A6D936]/15 border border-[#A6D936]/40 text-sm text-[#E9F8C8] flex items-start gap-3">
                        <MapPin size={18} className="text-[#A6D936] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <div>
                                <strong className="text-white">First Reporting Point:</strong> Please report first at{' '}
                                <strong className="text-[#A6D936]">Vivekananda Auditorium, CEG, Anna University</strong>{' '}
                                <strong className="text-white">before 9:30 AM</strong> for verification before proceeding to your event venues.
                            </div>
                            <div className="font-semibold text-white">
                                Please come with the hard copy of this receipt along with your College ID card.
                            </div>
                        </div>
                    </div>

                    {attendees.some(p => p.workshops.length > 0) && (
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs sm:text-sm text-amber-200">
                            <strong className="text-amber-300">Workshop Note:</strong> Lunch/food will not be provided during the
                            Agentic AI Workshop (Jan 23); <strong>tea and snacks will be provided</strong>.
                        </div>
                    )}

                    <div className="space-y-4">
                        {attendees.map((person, i) => {
                            const evRate = eventFees[collegeType]
                            const items = [
                                ...person.events.map((name, idx) => ({
                                    name,
                                    feeLabel: idx === 0 ? `₹${evRate} (Covers ${person.events.length} event${person.events.length > 1 ? 's' : ''})` : 'Included',
                                })),
                                ...person.workshops.map(name => ({
                                    name,
                                    feeLabel: `₹${workshopFee}`,
                                })),
                            ]
                            return (
                                <div key={receipt.ids[i] || i} className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-bold text-white text-base">{person.fullName}</span>
                                            {person.foodPreference && (
                                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-gray-200">
                                                    Food: {person.foodPreference}
                                                </span>
                                            )}
                                        </div>
                                        <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#A6D936]/15 text-[#C4E875] border border-[#A6D936]/30">
                                            MID: {receipt.ids[i]}
                                        </span>
                                    </div>
                                    <div className="space-y-2">
                                        {items.map(({ name, feeLabel }) => {
                                            const meta = EVENT_DETAILS_META[name] || { time: 'TBA', venue: 'TBA' }
                                            return (
                                                <div key={name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm bg-black/25 px-3 py-2 rounded-lg">
                                                    <div>
                                                        <span className="font-semibold text-white">{name}</span>
                                                        <span className="ml-2 text-xs font-mono text-[#A6D936]">{feeLabel}</span>
                                                    </div>
                                                    <span className="text-xs text-gray-300 font-mono">
                                                        {meta.time} · <span className="text-[#C4E875]">{meta.venue}</span>
                                                    </span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    <div className="text-center text-xs text-gray-400">
                        Helpdesk: <a href="mailto:mathrix.ceg@gmail.com" className="text-[#C4E875] underline">mathrix.ceg@gmail.com</a>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button type="button" className="signup-action inline-flex items-center gap-2" onClick={() => downloadAcknowledgement()}>
                            <Download size={16} /> Download Acknowledgement (PDF)
                        </button>
                        <button type="button" className="signup-back" onClick={() => window.location.reload()}>
                            Register more
                        </button>
                    </div>
                </section> : reviewing ?
                    <PaymentStep attendees={registrations} collegeType={collegeType} total={total}
                        onEdit={() => setStatus('editing')} onSubmitted={result => {
                            setReceipt(result)
                            setStatus('success')
                            downloadAcknowledgement(result)
                        }} /> :
                    <form onSubmit={submit}>
                        <div className="signup-sheet">
                            <div className="signup-toolbar">
                                <div ref={attendeeTabs} className="signup-people">
                                    {attendees.map((a, i) => <button type="button" key={i} aria-label={`Attendee ${i + 1}`} aria-pressed={active === i}
                                        onClick={() => { setActive(i); setMessage('') }}><span>Attendee</span> {i + 1}</button>)}
                                    {attendees.length < 3 && <button type="button" aria-label="Add attendee" onClick={() => {
                                        setAttendees([...attendees, newAttendee()])
                                        setActive(attendees.length)
                                        setMessage('')
                                    }}><Plus size={15} /> Add<span>attendee</span></button>}
                                    {attendees.length > 1 && <button type="button" aria-label="Remove current attendee"
                                        onClick={() => {
                                            setAttendees(attendees.filter((_, i) => i !== active))
                                            setActive(Math.max(0, active - 1))
                                            setMessage('')
                                        }}><Trash2 size={16} /></button>}
                                </div>
                                <div ref={collegeTabs} className="signup-switch sliding-tabs" role="group" aria-label="College type">
                                    {['ceg', 'other'].map(type => <button type="button" key={type}
                                        aria-pressed={collegeType === type} onClick={() => {
                                            setCollegeType(type)
                                            setMessage('')
                                        }}>{type === 'ceg' ? 'CEG' : 'Other college'}</button>)}
                                </div>
                            </div>
                            <div className="signup-columns" ref={personMotion}>
                                <div className="signup-fields" key={active}>
                                    {fields.map(([key, label, placeholder, type]) => {
                                        if (ceg && ['college', 'foodPreference'].includes(key)) return null
                                        const props = {
                                            required: true, name: key, value: person[key],
                                            onChange: e => update({ [key]: e.target.value })
                                        }
                                        return <label key={key}><span>{label}</span>
                                            {options[key] ? <Dropdown label={label} value={person[key]} required
                                                placeholder={placeholder} options={options[key].map(value => ({ value, label: value }))}
                                                onChange={value => update({ [key]: value })} /> : <input {...props} type={type || 'text'} placeholder={placeholder} />}
                                            {key === 'foodPreference' && (
                                                <small className="text-[11px] text-gray-400 leading-snug mt-1 block">
                                                    Food is provided on Feb 5 (main event) only — not on Jan 23 (workshop; tea &amp; snacks provided).
                                                </small>
                                            )}
                                        </label>
                                    })}
                                </div>
                                <div className="signup-events">
                                    <div className="signup-date"><strong>5 Feb · Events</strong><span>Up to 3 for ₹{fee}</span></div>
                                    {slots.map(([time, names]) => <label key={time}>{time}
                                        <Dropdown label={time + ' event'} value={person.events.find(name => names.includes(name)) || ''}
                                            onChange={value => selectEvent(names, value)}
                                            options={[{ value: '', label: 'No event' }, ...names.map(name => {
                                                const rule = TEAM_RULES[name]
                                                const full = closedEvents.includes(name) || (!rule.individual && !person.events.includes(name) && counts.get(name) >= rule.max)
                                                return { value: name, label: name, disabled: full, note: full ? 'Full' : rule.label.replace('exactly ', '') }
                                            })]} />
                                    </label>)}
                                    <div className="signup-team-needs" role="status" aria-live="polite" aria-atomic="true">
                                        {incompleteTeams.map(([name, count]) => {
                                            const needed = TEAM_RULES[name].min - count
                                            return <p key={name}><strong>{name}</strong> needs {needed} more {needed === 1 ? 'member' : 'members'}.</p>
                                        })}
                                    </div>
                                    <label className="signup-workshop">
                                        <input type="checkbox" checked={!!person.workshops.length}
                                            onChange={e => update({ workshops: e.target.checked ? [workshop] : [] })} />
                                        <span>23 Jan · {workshop}</span><strong>₹{workshopFee}</strong>
                                    </label>
                                    {conflict && <p role="alert">Treasure Hunt round 2 overlaps your 2 PM event.</p>}
                                </div>
                            </div>
                            {message && <p role="alert">Attendee {active + 1} · {message}</p>}
                            <div className="signup-bottom">
                                <button type="button" className="signup-back" onClick={() => setStatus('guidelines')}><ArrowLeft size={16} /> Guidelines</button>
                                <strong aria-live="polite">Total ₹{total}</strong>
                                <button className="signup-action" disabled={incompleteTeams.length > 0}>Review &amp; pay <ArrowRight size={17} /></button>
                            </div>
                        </div>
                    </form>}
        </div>
    </div>
}
