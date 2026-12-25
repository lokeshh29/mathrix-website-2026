import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { apiBase } from '../api'
import qrCode from '../assets/qr_code.jpeg'

function registrationForm(attendees, collegeType) {
  const form = new FormData()
  form.set('collegeType', collegeType)
  form.set('registrations', JSON.stringify(attendees))
  return form
}

export default function PaymentStep({ attendees, collegeType, total, onEdit, onSubmitted }) {
  const [quote, setQuote] = useState(null)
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
        } else if (result.amountDue !== total || (!result.demo && !result.qr)) {
          setError('The total could not be confirmed. Review the registration before paying.')
        } else {
          setQuote(result)
        }
      } catch {
        if (!controller.signal.aborted) setError('Payment details are unavailable. Please return to the form and try again.')
      }
    }
    loadQuote()
    return () => controller.abort()
  }, [attendees, collegeType, total])

  async function submit(e) {
    e.preventDefault()
    if (sending || !quote) return
    const reference = e.currentTarget.elements.transactionId.value.trim()
    if (!/^[0-9]{12}$/.test(reference)) {
      setError('Enter the 12-digit UPI Reference Number from your receipt.')
      return
    }
    const form = registrationForm(attendees, collegeType)
    form.set('transactionId', reference)
    setSending(true)
    setError('')
    try {
      const response = await fetch(apiBase + '/register/bulk', { method: 'POST', body: form })
      const result = await response.json()
      if (!response.ok) {
        setError(typeof result.detail === 'string' ? result.detail : 'Check the registration details and UPI Reference Number.')
        return
      }
      onSubmitted(result)
    } catch {
      setError('Could not confirm submission. Keep your receipt and retry with the same UPI Reference Number. Do not pay again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="signup-payment">
      <div className="signup-sheet">
        <div className="signup-review">
          <details>
            <summary>{attendees.length} {attendees.length === 1 ? 'attendee' : 'attendees'} · View selections</summary>
            {attendees.map((a,i) => <p key={i}><strong>{a.fullName}</strong> · {[...a.events,...a.workshops].join(', ')}</p>)}
          </details>
          <strong>Total ₹{total}</strong>
        </div>
        {!quote && !error && <p role="status">Checking total…</p>}
        {quote && <div className="signup-pay-grid">
          {quote.demo ? <p>Demo only. Use 012345678901 as the UPI Reference Number.</p> :
            <div className="signup-qr">
              <img src={qrCode} width="244" height="244" alt={`UPI QR for ₹${total} to ${quote.payee}`}/>
              <p className="text-sm font-semibold text-[#C4E875] mt-2">Scan &amp; enter ₹{total}</p>
            </div>}
          <div className="signup-reference">
            {!quote.demo && <>
              <p>Scan to pay <strong>₹{total}</strong> to {quote.payee}<br/>{quote.upiId}</p>
            </>}
            <label>UPI Reference Number
              <input name="transactionId" type="text" inputMode="numeric" required pattern="[0-9]{12}"
                placeholder="12 digits" title="Enter exactly 12 digits" autoComplete="off" spellCheck={false} readOnly={sending}/>
            </label>
            <p>Find the 12-digit number on your UPI receipt. If you already paid, do not pay again.</p>

          </div>
        </div>}
        {error && <p role="alert">{error}</p>}
        <div className="signup-bottom">
          <button type="button" disabled={sending} onClick={onEdit} className="signup-back"><ArrowLeft size={16}/> Edit registration</button>
          <button disabled={sending || !quote} className="signup-action">
            {sending ? 'Submitting…' : 'Submit for verification'} <ArrowRight size={17}/>
          </button>
        </div>
      </div>
    </form>
  )
}
