import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, download, money, openCheckout, saveToken } from '../checkout'
import PageArt from '../components/PageArt'
import './enrollment.css'

function Login({onLogin}) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [challenge, setChallenge] = useState(null)
  const [profile, setProfile] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const details = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError('')
    try {
      if (!challenge) {
        setChallenge(await api('/auth/code', {email}))
      } else {
        const result = await api('/auth/verify', {email, code, profile: profile ? details : null})
        if (result.needsProfile) setProfile(true)
        else {
          saveToken(result.token)
          onLogin()
        }
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <form className="mx-panel mx-login" onSubmit={submit}>
    <h2>{profile ? 'Complete your profile' : challenge ? 'Verify your email' : 'Register or sign in'}</h2>
    <label>Email address<input required type="email" autoComplete="email" readOnly={!!challenge}
      value={email} onChange={e => setEmail(e.target.value.trim())}/></label>
    {challenge && !profile && <>
      <p>{challenge.demoCode ? 'Local demo code · ' + challenge.demoCode : 'Check your inbox for the six-digit code. It expires in five minutes.'}</p>
      <label>Verification code<input required inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"
        value={code} onChange={e => setCode(e.target.value)}/></label>
    </>}
    {profile && <div className="mx-fields">
      {Object.entries({fullName:'Full name', phone:'Mobile number', college:'College', department:'Department', course:'Course', year:'Year of study'}).map(([name, label]) =>
        <label key={name}>{label}<input name={name} required maxLength={100}
          {...(name === 'phone' && {pattern:'[0-9]{10}', inputMode:'tel', placeholder:'10 digits'})}
          {...(name === 'year' && {type:'number', min:1, max:8})}/></label>)}
    </div>}
    {error && <p role="alert">{error}</p>}
    <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : profile ? 'Create my MID' : challenge ? 'Verify code' : 'Get sign-in code'}</button>
    {challenge && <button type="button" className="mx-link" onClick={() => {
      setChallenge(null); setProfile(false); setCode(''); setError('')
    }}>Change email or request another code</button>}
  </form>
}

function Join({event, run, busy}) {
  const size = event.size
  return <form className="mx-panel" onSubmit={e => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    run(async () => {
      await api('/enrollments', {eventId:event._id, teamName:form.get('team') || '', members:form.getAll('member')})
      return size > 1 ? 'Invitations sent. Members can accept in My Events.' : 'Review the total below to finish enrolling.'
    })
  }}>
    <small>Selected event</small><h2>{event.name}</h2>
    <p>{size === 1 ? 'Individual' : 'Team of ' + size} · {money(event.fee)} {event.perMember ? 'per person' : size > 1 ? 'per team' : ''} · {event.remaining} available</p>
    {size > 1 && <>
      <label>Team name<input required name="team" maxLength={80}/></label>
      <div className="mx-fields">{Array.from({length:size-1}, (_, i) =>
        <label key={i}>Member {i+2} MID<input required name="member" placeholder="MX2700001"/></label>)}</div>
    </>}
    <button disabled={busy || !event.remaining} className="btn btn-primary">{size > 1 ? 'Invite team' : 'Review enrollment'}</button>
  </form>
}

function Entry({item, student, run, busy, refresh}) {
  const [demo, setDemo] = useState(false)
  const leader = item.leader === student._id
  const waiting = item.members.filter(m => !item.accepted.includes(m))
  const base = '/enrollments/' + item._id
  const action = path => run(async () => { await api(base + path, {}) })
  const simulate = outcome => run(async () => {
    setDemo(false)
    await api('/demo/' + item._id + '/' + outcome, {})
    return outcome === 'failed' ? 'Demo payment failed. You can retry.' : 'Demo payment confirmed.'
  })
  async function pay() {
    const order = await api(base + '/checkout', {amount:item.amount})
    if (order.status === 'CONFIRMED') return 'Enrollment confirmed.'
    if (order.mode === 'demo') {
      setDemo(true)
      return ''
    }
    await refresh()
    const response = await openCheckout(order, student)
    if (!response) return 'Checkout closed. Check your status before retrying.'
    const result = await api('/payments/verify', {...response, enrollmentId:item._id})
    return result.status === 'HELD' ? 'Verifying payment…' : 'Payment status updated.'
  }
  return <article className="mx-panel">
    <div className="mx-row"><small>{item.status === 'HELD' ? 'Payment pending' : item.status}</small><strong>{money(item.amount)}</strong></div>
    <h2>{item.name}</h2>
    {item.members.length > 1 && <p>{item.team} · Leader {item.leader}<br/>{item.members.join(' · ')}</p>}
    {item.status === 'HELD' && <p>Reserved until {new Date(item.expires * 1000).toLocaleTimeString()}. If already paid, wait for confirmation.</p>}
    {item.status === 'REVIEW' && <p>Payment received. Please contact the organizers before paying again.</p>}
    {item.status === 'DRAFT' && waiting.length > 0 && <p>Awaiting acceptance from {waiting.join(', ')}</p>}
    <div className="mx-actions">
      {item.status === 'DRAFT' && <>
        {waiting.includes(student._id) && <button disabled={busy} className="btn btn-primary" onClick={() => action('/accept')}>Accept invitation</button>}
        <button disabled={busy} className="mx-link" onClick={() => action('/cancel')}>{leader ? 'Cancel draft' : 'Decline team'}</button>
      </>}
      {leader && !waiting.length && ['DRAFT','HELD'].includes(item.status) && (demo ?
        <><button disabled={busy} className="btn btn-primary" onClick={() => simulate('captured')}>Simulate success</button>
          <button disabled={busy} className="mx-link" onClick={() => simulate('failed')}>Simulate failure</button></> :
        <button disabled={busy} className="btn btn-primary" onClick={() => run(pay)}>{item.amount ? 'Pay ' + money(item.amount) : 'Confirm free entry'}</button>)}
      {item.status === 'CONFIRMED' && <>
        <button disabled={busy} className="btn btn-primary" onClick={() => run(() => download(item,'ticket'))}>Download ticket</button>
        {leader && item.paymentId && <button disabled={busy} className="mx-link" onClick={() => run(() => download(item,'receipt'))}>Receipt</button>}
      </>}
    </div>
  </article>
}

export default function Register() {
  const [search, setSearch] = useSearchParams()
  const id = search.get('event')
  const [logged, setLogged] = useState(!!sessionStorage.getItem('mathrixSession'))
  const [data, setData] = useState(null)
  const [events, setEvents] = useState([])
  const [archive, setArchive] = useState([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    const [result, catalog] = await Promise.all([api('/me/enrollments'), api('/events')])
    setData(result)
    setEvents(catalog.events)
  }
  useEffect(() => {
    if (!logged) return
    api('/me/legacy').then(setArchive).catch(() => setArchive([]))
    const update = () => refresh().catch(err => {
      setMessage(err.message)
      if (!sessionStorage.getItem('mathrixSession')) setLogged(false)
    })
    update()
    const timer = setInterval(update, 8000)
    return () => clearInterval(timer)
  }, [logged])

  async function run(work) {
    setBusy(true)
    setMessage('')
    try {
      setMessage(await work() || '')
    } catch (error) {
      setMessage(error.message)
    } finally {
      if (sessionStorage.getItem('mathrixSession')) await refresh().catch(err => setMessage(err.message))
      setBusy(false)
    }
  }
  const selected = events.find(e => e._id === id)
  const active = data?.entries.find(e => e.eventId === id && !['EXPIRED','REFUNDED'].includes(e.status))
  return <div className="container mx-auto px-4 mx-enroll">
    <header className="route-title"><div>
      <h1>{logged ? 'My Events' : 'Mathrix ID'}</h1>
      <p>{logged ? 'Manage your teams, payments and tickets.' : 'Get your MID for free. Pay only for the events you join.'}</p>
    </div><PageArt page="register"/></header>
    {message && <p role="status" className="mx-notice">{message}</p>}
    {!logged ? <Login onLogin={() => setLogged(true)}/> : !data ? <p>Loading your profile…</p> : <>
      <div className="mx-panel mx-row">
        <div><small>{data.student.fullName} · {data.student.email}</small><h2>{data.student._id}</h2></div>
        <div className="mx-actions"><Link className="btn btn-primary" to="/events">Explore events</Link>
          <button className="mx-link" onClick={async () => {
            await api('/auth/logout', {}).catch(() => {})
            saveToken(null); setLogged(false); setData(null); setArchive([]); setMessage(''); setSearch({})
          }}>Sign out</button></div>
      </div>
      {data.mode !== 'live' && <p className="mx-notice">{data.mode === 'demo' ? 'Local demo' : 'Razorpay test mode'} · No real payments or valid tickets</p>}
      {selected && !active && <Join key={id} event={selected} run={run} busy={busy}/>}
      {id && !selected && !active && <p>This event is no longer available.</p>}
      <div className="mx-grid">
        {[...data.entries].sort((a,b) => Number(b._id === active?._id) - Number(a._id === active?._id)).map(item =>
          <Entry key={item._id} item={item} student={data.student} busy={busy} run={run} refresh={refresh}/>)}
      </div>
      {!id && !data.entries.length && <p>Your MID is ready. Choose an event to get started.</p>}
      {!!data.payments.length && <details className="mx-panel">
        <summary>Payment history</summary>
        {data.payments.map(payment => <div className="mx-row" key={payment._id}>
          <span>{data.entries.find(row => row._id === payment.enrollmentId)?.name} · {payment._id}</span>
          <strong>{money(payment.amount)} · {payment.status}
            {payment.refunded > 0 && ' · Refunded ' + money(payment.refunded)}</strong>
        </div>)}
      </details>}
      {archive.map(old => <button key={old.mathrixId} className="btn btn-outline" onClick={() => run(() => download(old, 'ticket'))}>
        Archived ticket · {old.edition} · {old.mathrixId}
      </button>)}
    </>}
  </div>
}
