import Dropdown from '../components/Dropdown'
import { useChangeMotion, useTabHighlight } from '../components/useChangeMotion'
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Plus, Trash2, CheckCircle, Clock3, Info } from 'lucide-react'
import { attendeeFee, eventFees, workshopFee } from '../fees'
import AcknowledgementDownload from '../components/AcknowledgementDownload'
import PaymentStep from '../components/PaymentStep'
import { apiBase } from '../api'
import { Link } from 'react-router-dom'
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
    ['course', 'Course', 'B.E. / B.Tech'],
    ['specialization', 'Specialization', 'Computer Science'],
    ['college', 'College name', 'Enter your college name'],
    ['foodPreference', 'Food preference', 'Select meal'],
]
const options = { year: ['1', '2', '3', '4', '5'], foodPreference: ['Veg', 'Non-Veg'] }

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
                            <p>Choose up to three events, one per time slot. The price covers all your events.</p>
                            <dl className="signup-fees">
                                <div><dt>CEG students</dt><dd>{eventFees.ceg ? '₹' + eventFees.ceg : 'Free'}</dd></div>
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
                            <p>If your group owes a fee, pay once by UPI and enter the 12-digit reference number. <strong>Fees are non-refundable.</strong></p>
                            <p>Free groups can download acknowledgements immediately. Paid groups can download them after payment verification. Save your MID for later.</p>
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
    const [submission, setSubmission] = useState(null)
    const [closedEvents, setClosedEvents] = useState([])
    const attendeeTabs = useTabHighlight(status + active)
    const collegeTabs = useTabHighlight(status + collegeType)
    const stepMotion = useChangeMotion(status)
    const personMotion = useChangeMotion(active + ':' + collegeType + ':' + attendees.length)
    const reviewing = status === 'payment'
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
    }, [status, submission, active])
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
    const total = attendees.reduce((sum, a) => sum + attendeeFee(a, collegeType), 0)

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

    const confirmed = submission?.status === 'verified'
    if (submission) return <div className="signup ack">
        <header className="signup-heading"><h1>Registration <em>{confirmed ? 'confirmed' : 'submitted'}</em></h1></header>
        <section className="signup-sheet ack-panel">
            <p className="ack-label">{confirmed
                ? <><CheckCircle size={16} /> Free entry · No payment required</>
                : <><Clock3 size={16} /> Payment pending verification</>}</p>
            <p>Save each Mathrix ID (MID) below. {confirmed
                ? 'Download your acknowledgement now or use your MID to get another copy later.'
                : 'Each attendee can download their acknowledgement by MID after payment verification.'}</p>
            <div>{submission.ids.map((mid, i) =>
                <div className="ack-row" key={mid}>
                    <strong>{attendees[i].fullName}</strong>
                    <code>{mid}</code>
                    {confirmed ? <AcknowledgementDownload mid={mid} /> :
                        <Link to="/register/acknowledgement" state={{ mid }}>Check status <ArrowRight size={16} /></Link>}
                </div>)}</div>
            {submission.amountDue > 0 ? <p>Group total ₹{submission.amountDue} · UPI reference {submission.transactionId}</p>
                : <p>Bring your CEG ID on the event day.</p>}
        </section>
    </div>

    return <div className="signup">
        <header className="signup-heading">
            <h1>Event <em>registration</em></h1>
            <ol aria-label="Registration progress">
                {['Guidelines', 'Attendees', ceg && !total ? 'Review' : 'Payment'].map((label, index) =>
                    <li key={label} aria-current={index === (reviewing ? 2 : status === 'editing' ? 1 : 0) ? 'step' : undefined}>
                        {label}
                    </li>)}
            </ol>
        </header>
        {status === 'guidelines' && <Link className="ack-link" to="/register/acknowledgement">
            Already registered? Check status or get your PDF <ArrowRight size={16} />
        </Link>}
        <div ref={stepMotion}>
            {status === 'guidelines' ? <Guidelines onContinue={() => setStatus('editing')} /> :
                reviewing ?
                    <PaymentStep attendees={registrations} collegeType={collegeType} total={total}
                        onEdit={() => setStatus('editing')} onSubmitted={setSubmission} /> :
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
                                            required: true, name: key, value: person[key], maxLength: key === 'fullName' ? 90 : 150,
                                            onChange: e => update({ [key]: e.target.value })
                                        }
                                        return <label key={key}><span>{label}</span>
                                            {options[key] ? <Dropdown label={label} value={person[key]} required
                                                placeholder={placeholder} options={options[key].map(value => ({ value, label: value }))}
                                                onChange={value => update({ [key]: value })} /> : <input {...props} type={type || 'text'} placeholder={placeholder} />}
                                        </label>
                                    })}
                                </div>
                                <div className="signup-events">
                                    <div className="signup-date"><strong>5 Feb · Events</strong><span>Up to 3 {fee ? 'for ₹' + fee : 'for free'}</span></div>
                                    <div className="event-slots">
                                        {slots.map(([time, names]) => {
                                            const chosen = person.events.find(name => names.includes(name))
                                            return <Dropdown key={time} label={time + ' event'} value={chosen || ''}
                                                prefix={<span className="slot-time"><Clock3 size={15} />{time}</span>}
                                                placeholder="Select event"
                                                onChange={value => selectEvent(names, value)}
                                                options={[{ value: '', label: 'No event' }, ...names.map(name => {
                                                    const rule = TEAM_RULES[name]
                                                    const full = closedEvents.includes(name) || (!rule.individual && !person.events.includes(name) && counts.get(name) >= rule.max)
                                                    return { value: name, label: name, disabled: full, note: full ? 'Full' : rule.label.replace('exactly ', '') }
                                                })]} />
                                        })}
                                    </div>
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
                            {!ceg && <p className="meal-note">
                                <Info size={16} aria-hidden="true" />
                                <span>Meals are provided on 5 Feb only. The 23 Jan workshop includes tea and snacks.</span>
                            </p>}
                            {message && <p role="alert">Attendee {active + 1} · {message}</p>}
                            <div className="signup-bottom">
                                <button type="button" className="signup-back" onClick={() => setStatus('guidelines')}><ArrowLeft size={16} /> Guidelines</button>
                                <strong aria-live="polite">Total ₹{total}</strong>
                                <button className="signup-action" disabled={incompleteTeams.length > 0}>{ceg && !total ? 'Review' : 'Review & pay'} <ArrowRight size={17} /></button>
                            </div>
                        </div>
                    </form>}
        </div>
    </div>
}
