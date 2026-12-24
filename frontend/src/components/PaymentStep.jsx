import { useEffect, useState } from 'react'
import { apiBase } from '../api'

function registrationForm(attendees, collegeType) {
  const form = new FormData()
  form.set('collegeType', collegeType)
  form.set('registrations', JSON.stringify(attendees))
  return form
}

export default function PaymentStep({ attendees, collegeType, total, summary, onEdit, onSubmitted }) {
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
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{5,63}$/.test(reference)) {
      setError('Enter the 6–64 character transaction ID from your payment receipt.')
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
        setError(typeof result.detail === 'string' ? result.detail : 'Check the registration details and transaction ID.')
        return
      }
      onSubmitted(result)
    } catch {
      setError('Could not confirm submission. Keep your receipt and retry with the same transaction ID. Do not pay again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="border-y border-white/15 py-5 space-y-3">
        <h2 className="text-2xl">Review and pay</h2>
        {summary.map(item => <p key={item.key}>{item.eventName} · {item.members.join(', ')}</p>)}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <strong>Total for {attendees.length} {attendees.length === 1 ? 'attendee' : 'attendees'}</strong>
          <strong className="text-3xl text-pink-300">₹{total}</strong>
        </div>
        <button type="button" disabled={sending} onClick={onEdit} className="underline text-pink-300">Edit registration</button>
      </div>
      {!quote && !error && <p role="status">Checking the registration total…</p>}
      {quote && <>
        {quote.demo ? (
          <p className="text-amber-200">Demo registration. No money will be collected. Use a sample transaction ID such as DEMO123456.</p>
        ) : (
          <div className="grid md:grid-cols-[260px_1fr] gap-6 items-center">
            <div className="text-center">
              <img src={quote.qr} width="260" height="260" alt={`UPI QR for ₹${total} to ${quote.payee}`}
                className="mx-auto rounded-lg bg-white" />
              <a href={quote.qr} download={`Mathrix-${total}.png`} className="inline-block mt-3 text-pink-300 underline">
                Save QR code
              </a>
            </div>
            <div className="space-y-3">
              <p>Scan the QR or open your UPI app to pay once for this registration.</p>
              <p><strong>{quote.payee}</strong><br />{quote.upiId}</p>
              <p>Check the recipient and ₹{total} in your app before paying. If you already paid, enter the transaction ID below.</p>
              <a className="btn btn-outline" href={quote.uri}>Pay ₹{total} with UPI</a>
            </div>
          </div>
        )}
        <label className="block font-semibold" htmlFor="transaction-id">Transaction ID / UTR</label>
        <input id="transaction-id" name="transactionId" required minLength={6} maxLength={64}
          autoComplete="off" spellCheck={false} readOnly={sending}
          className="w-full bg-black/30 border border-white/20 rounded-lg px-4 py-3" />
        <p className="text-sm text-gray-400">The organizers will check this ID and the amount against their payment records before confirming your registration.</p>
      </>}
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <button type="submit" disabled={sending || !quote} className="btn btn-primary w-full justify-center disabled:opacity-50">
        {sending ? 'Submitting…' : 'Submit for verification'}
      </button>
    </form>
  )
}
