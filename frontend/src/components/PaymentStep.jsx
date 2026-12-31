import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, IdCard, Upload, Users } from 'lucide-react'
import { attendeeFee } from '../fees'
import { apiBase } from '../api'

function registrationForm(attendees, collegeType) {
  const form = new FormData()
  form.set('collegeType', collegeType)
  form.set('registrations', JSON.stringify(attendees))
  return form
}

export default function PaymentStep({ attendees, collegeType, total, onEdit, onSubmitted }) {
  const [quote, setQuote] = useState(null)
  const [screenshot, setScreenshot] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function loadQuote() {
      try {
        const response = await fetch(apiBase + '/register/bulk/quote', {
          method: 'POST', body: registrationForm(attendees, collegeType), signal: controller.signal,
        })
        const result = await response.json()
        if (!response.ok) {
          setError(typeof result.detail === 'string' ? result.detail : 'Check the registration details.')
        } else if (result.amountDue !== total || (total > 0 && !result.demo && !result.qr)) {
          setError('The total could not be confirmed. Review the registration before paying.')
        } else {
          setQuote(result)
        }
      } catch {
        if (!controller.signal.aborted) setError('Registration details are unavailable. Please return to the form and try again.')
      }
    }
    loadQuote()
    return () => controller.abort()
  }, [attendees, collegeType, total])

  async function submit(e) {
    e.preventDefault()
    if (sending || !quote) return
    const reference = e.currentTarget.elements.transactionId?.value.trim()
    if (total && !/^[0-9]{12}$/.test(reference)) {
      setError('Enter the 12-digit UPI Reference Number from your receipt.')
      return
    }
    if (total && !quote.demo && !screenshot) {
      setError('Please upload a screenshot of your payment.')
      return
    }
    const form = registrationForm(attendees, collegeType)
    if (total) form.set('transactionId', reference)
    if (screenshot) {
      form.set('screenshot', screenshot)
    }
    setSending(true)
    setError('')
    try {
      const response = await fetch(apiBase + '/register/bulk', { method: 'POST', body: form })
      const result = await response.json()
      if (!response.ok) {
        setError(typeof result.detail === 'string' ? result.detail : 'Check the registration details.')
        return
      }
      onSubmitted(result)
    } catch {
      setError(!total ? 'Could not confirm submission. Please contact the organizers.' : 'Could not confirm submission. Keep your receipt and retry with the same UPI Reference Number. Do not pay again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="signup-payment">
      <div className="signup-sheet">
        <header className="signup-review">
          <h2><Users size={20} aria-hidden="true" /> {attendees.length} {attendees.length === 1 ? 'attendee' : 'attendees'}</h2>
          <span>Total <strong>₹{total}</strong></span>
        </header>
        <ul className="review-attendees">
          {attendees.map((person, index) => {
            const fee = attendeeFee(person, collegeType)
            return <li key={index}>
              <div className="review-person">
                <strong>{person.fullName}</strong>
                <span>{person.email}</span>
              </div>
              <div className="review-selections">
                {person.workshops.length > 0 && <p><time dateTime="2027-01-23">23 Jan</time>{person.workshops.join(', ')}</p>}
                {person.events.length > 0 && <p><time dateTime="2027-02-05">5 Feb</time>{person.events.join(' · ')}</p>}
              </div>
              <strong className="review-fee">{fee ? '₹' + fee : 'Free'}</strong>
            </li>
          })}
        </ul>
        {!quote && !error && <p role="status">Checking total…</p>}
        {quote && !total && <p className="review-id-note">
          <IdCard size={21} aria-hidden="true" />
          <span>CEG symposium entry is free. Bring your college ID on the event day.</span>
        </p>}
        {quote && total > 0 && <div className="signup-pay-grid">
          {quote.demo ? <p>Demo only. Use 012345678901 as the UPI Reference Number.</p> :
            <div className="signup-qr">
              <img src={quote.qr} width="244" height="244" alt={`UPI QR for ₹${total} to ${quote.payee}`}/>
              <p className="text-sm font-semibold text-[#b9e3c9] mt-2">Scan to pay ₹{total}</p>
            </div>}
          <div className="signup-reference">
            {!quote.demo && <>
              <p>Scan to pay <strong>₹{total}</strong> to {quote.payee}<br/>{quote.upiId}</p>
            </>}
            <label>UPI Reference Number
              <input name="transactionId" type="text" inputMode="numeric" required pattern="[0-9]{12}"
                placeholder="12 digits" title="Enter exactly 12 digits" autoComplete="off" spellCheck={false} readOnly={sending}/>
            </label>
            <label className="payment-upload">
              <span>Payment screenshot {quote.demo && '(optional)'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={sending}
                onChange={e => {
                  const file = e.target.files?.[0]
                  const invalid = file && (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
                  setError(invalid ? 'Choose a JPG, PNG or WebP file up to 5 MB.' : '')
                  if (invalid) e.target.value = ''
                  setScreenshot(invalid ? null : file)
                }} />
              <span className="upload-target"><Upload size={16}/> {screenshot?.name || 'Choose JPG, PNG or WebP · Up to 5 MB'}</span>
            </label>
            <p>Find the 12-digit number on your UPI receipt. If you already paid, do not pay again.</p>

          </div>
        </div>}
        {error && <p role="alert">{error}</p>}
        <div className="signup-bottom">
          <button type="button" disabled={sending} onClick={onEdit} className="signup-back"><ArrowLeft size={16}/> Edit registration</button>
          <button disabled={sending || !quote} className="signup-action">
            {sending ? 'Submitting…' : total ? 'Submit for verification' : 'Submit registration'} <ArrowRight size={17}/>
          </button>
        </div>
      </div>
    </form>
  )
}
