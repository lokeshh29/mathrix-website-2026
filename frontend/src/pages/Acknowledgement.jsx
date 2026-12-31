import AcknowledgementDownload from '../components/AcknowledgementDownload'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, CheckCircle, Clock3, Search } from 'lucide-react'
import { apiBase } from '../api'
import './register.css'

export default function Acknowledgement() {
    const { state } = useLocation()
    const [mid, setMid] = useState(state?.mid || '')
    const [record, setRecord] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    async function checkStatus() {
        setBusy(true)
        setError('')
        setRecord(null)
        try {
            const response = await fetch(`${apiBase}/acknowledgements/status`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mid: mid.trim() }),
            })
            if (!response.ok) {
                const result = await response.json()
                throw new Error(result.detail || 'Please retry.')
            }
            setRecord(await response.json())
        } catch (err) {
            setError(err.message)
        } finally {
            setBusy(false)
        }
    }

    return <div className="signup ack">
        <Link className="ack-link" to="/register"><ArrowLeft size={16} /> Registration</Link>
        <header className="signup-heading"><h1>Registration <em>acknowledgement</em></h1></header>
        <section className="signup-sheet ack-panel">
            <form onSubmit={e => { e.preventDefault(); checkStatus() }}>
                <label>Mathrix ID (MID)
                    <input required value={mid} disabled={busy} maxLength={12} autoComplete="off"
                        placeholder="Enter your 12-character MID" onChange={e => {
                            setMid(e.target.value.toUpperCase())
                            setRecord(null)
                            setError('')
                        }} />
                </label>
                <button className="signup-action" disabled={busy}><Search size={16} /> Check status</button>
            </form>
            {error && <p role="alert">{error}</p>}
            <div aria-live="polite">
                {busy && <p>Checking registration…</p>}
                {record?.status === 'pending' && <>
                    <p className="ack-label"><Clock3 size={16} /> Registration pending approval</p>
                    <p>Check back with this MID after the organizers approve your registration.</p>
                </>}
                {record?.status === 'verified' && <article>
                    <p className="ack-label"><CheckCircle size={16} /> {record.amount ? 'Payment verified · ₹' + record.amount : 'Registration confirmed · Free entry'}</p>
                    <h2>{record.fullName}</h2>
                    <p>{record.college} · MID <code>{record.mathrixId}</code></p>
                    <div>{record.schedule.map(event => <div className="ack-row" key={event.name}>
                        <strong>{event.name}</strong><span>{event.time}</span><span>{event.venue}</span>
                    </div>)}</div>
                    <p>{record.reporting}</p>
                    <AcknowledgementDownload mid={record.mathrixId} />
                </article>}
            </div>
        </section>
    </div>
}
