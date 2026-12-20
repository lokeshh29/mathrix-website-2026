import {useEffect, useState} from 'react'
import {api, money} from '../checkout'
import './enrollment.css'

export default function PaymentAdmin({password}) {
  const [report, setReport] = useState(null)
  const [message, setMessage] = useState('')
  const [revision, setRevision] = useState(0)
  const [search, setSearch] = useState('')
  async function verify(student) {
    try {
      await api('/admin/students/' + student._id + '/eligibility', {verifiedCEG:!student.verifiedCEG},
        {method:'PUT', headers:{'X-Admin-Secret':password}})
      setRevision(n => n+1)
    } catch (err) { setMessage(err.message) }
  }
  useEffect(() => {
    api('/admin/payments', null, {headers:{'X-Admin-Secret':password}})
      .then(setReport).catch(e => setMessage(e.message))
  }, [password, revision])

  async function save(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const event = Object.fromEntries(form)
    for (const key of ['fee','size','capacity']) event[key] = Number(event[key])
    for (const key of ['perMember','published']) event[key] = form.has(key)
    event.cegFee = event.cegFee === '' ? null : Number(event.cegFee)
    event.closesAt = event.closesAt ? Number(event.closesAt) : null
    try {
      await api('/admin/events/' + event.slug, event, {method:'PUT', headers:{'X-Admin-Secret':password}})
      setMessage('Event saved.')
      setRevision(n => n+1)
    } catch (err) { setMessage(err.message) }
  }

  return <section className="mx-enroll">
    <h2>Event payments · {report?.mode}</h2>
    <button className="btn btn-outline" onClick={() => setRevision(n => n+1)}>Refresh report</button>
    <p role="status">{message}</p>
    <details className="mx-panel"><summary>Student directory and CEG eligibility</summary>
      <label>Find by MID<input value={search} onChange={e => setSearch(e.target.value.toUpperCase())}/></label>
      {report?.students.filter(s => s._id.includes(search)).map(s => <div className="mx-row" key={s._id}>
        <span>{s._id} · {s.fullName} · {s.college}</span>
        <button className="mx-link" onClick={() => verify(s)}>{s.verifiedCEG ? 'Revoke CEG verification' : 'Verify CEG eligibility'}</button>
      </div>)}
    </details>
    {report && [...report.events, {}].map(event => <article key={event._id || 'new'} className="mx-panel">
      {event._id && <>
        <h2>{event.name}</h2>
        <p>Gross {money(event.gross)} · Refunded {money(event.refunded)} · Net {money(event.gross-event.refunded)}</p>
        <details><summary>Roster and payments</summary>
          {event.entries.map(row => <p key={row._id}>{row.status} · {row.team} {row.members.join(', ')} · {row._id}</p>)}
          {event.payments.map(p => <p key={p._id}>{p.review && 'REVIEW · '}{p.status} · {money(p.amount)} · {p._id} · {p.enrollmentId}</p>)}
        </details>
      </>}
      <details><summary>{event._id ? 'Edit event' : 'Add an event'}</summary>
        <form className="mx-panel" onSubmit={save}>
          <label>Event slug<input name="slug" required pattern="[a-z0-9\-]+" defaultValue={event._id} readOnly={!!event._id}/></label>
          <label>Title<input name="name" required defaultValue={event.name}/></label>
          <div className="mx-fields">{Object.entries({edition:'Edition', fee:'Price in paise', cegFee:'Verified CEG price in paise', size:'People per entry', capacity:'Maximum entries', closesAt:'Deadline (Unix seconds)'}).map(([key,label]) =>
            <label key={key}>{label}<input name={key} type="number" min="0" required={!['cegFee','closesAt'].includes(key)} defaultValue={event[key] ?? ''}/></label>)}</div>
          <label>Charge per person<input name="perMember" type="checkbox" defaultChecked={event.perMember}/></label>
          <label>Publish<input name="published" type="checkbox" defaultChecked={event.published}/></label>
          <button className="btn btn-primary">Save event</button>
        </form>
      </details>
    </article>)}
  </section>
}
