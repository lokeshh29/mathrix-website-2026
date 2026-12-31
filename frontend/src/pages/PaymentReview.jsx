import { useEffect, useRef, useState } from 'react'
import { X, ZoomIn, ZoomOut } from 'lucide-react'
import { apiBase } from '../api'

export default function PaymentReview({ reg, members, password, onClose, onVerify }) {
    const free = reg.amountDue === 0
    const dialog = useRef(null)
    const [image, setImage] = useState('')
    const [failed, setFailed] = useState(false)
    const [zoom, setZoom] = useState(1)
    const confirmation = useRef(null)
    const viewer = useRef(null)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const node = dialog.current
        node.showModal()
        return () => node.close()
    }, [])

    useEffect(() => {
        if (!reg.screenshotUrl) return
        const controller = new AbortController()
        let url
        async function load() {
            // Only send the admin header to the configured API, including for legacy URLs.
            const file = reg.screenshotUrl.split('/').pop()
            const res = await fetch(apiBase + '/uploads/' + encodeURIComponent(file), {
                headers: { 'X-Admin-Secret': password }, signal: controller.signal, redirect: 'error',
            })
            if (!res.ok) throw new Error()
            const blob = await res.blob()
            if (controller.signal.aborted) return
            url = URL.createObjectURL(blob)
            setImage(url)
        }
        load().catch(() => { if (!controller.signal.aborted) setFailed(true) })
        return () => {
            controller.abort()
            if (url) URL.revokeObjectURL(url)
        }
    }, [reg.screenshotUrl, password])

    function resize(scale) {
        const node = viewer.current
        const left = (node.scrollLeft + node.clientWidth / 2) * scale / zoom
        const top = (node.scrollTop + node.clientHeight / 2) * scale / zoom
        setZoom(scale)
        requestAnimationFrame(() => node.scrollTo(left - node.clientWidth / 2, top - node.clientHeight / 2))
    }

    async function approve() {
        if (saving) return
        setSaving(true)
        try {
            await onVerify(reg)
        } catch (err) {
            confirmation.current?.close()
            setError(err.message)
            setSaving(false)
        }
    }

    return <dialog className="payment-review" ref={dialog} aria-labelledby="review-title"
        onCancel={e => { e.preventDefault(); if (!saving) onClose() }}>
        <div className="review-title">
            <strong id="review-title">{free ? 'CEG registration' : 'Payment details'}</strong>
            <button disabled={saving} onClick={onClose} aria-label="Close review"><X size={20}/></button>
        </div>
        <div className="review-body">
            {!free && <div>
                <div className="review-image" ref={viewer} data-lenis-prevent>
                    {!reg.screenshotUrl ? <p>No screenshot was stored with this payment.</p>
                        : failed ? <p role="alert">Unable to load the screenshot.</p>
                        : image ? <img alt="Payment screenshot" src={image} onError={() => setFailed(true)}
                            style={{ width: zoom * 100 + '%', height: zoom * 100 + '%' }} />
                        : <p>Loading screenshot…</p>}
                </div>
                {image && !failed && <div className="review-zoom">
                    <button aria-label="Zoom out" disabled={zoom <= 1} onClick={() => resize(zoom - 0.5)}><ZoomOut size={17}/></button>
                    <button onClick={() => resize(1)}>Fit · {zoom * 100}%</button>
                    <button aria-label="Zoom in" disabled={zoom >= 4} onClick={() => resize(zoom + 0.5)}><ZoomIn size={17}/></button>
                    <a href={image} download="payment.jpg">Download</a>
                </div>}
            </div>}
            <div className="review-info" style={free ? { gridColumn: '1 / -1' } : undefined}>
                {free ? <strong>No payment required</strong> : <><p>UPI reference</p><strong>{reg.transactionId}</strong></>}
                <p>Group total</p><strong>{reg.amountDue == null ? '—' : '₹' + reg.amountDue}</strong>
                <p>{reg.timestamp && new Date(reg.timestamp).toLocaleString()}</p>
                <ul>{members.map(m => <li key={m.mathrixId || m.email}>{m.fullName} · {m.mathrixId}</li>)}</ul>
                {reg.paymentStatus === 'pending' ? <>
                    {free ? <p>Review the CEG attendees before approving this registration.</p> : <p>Match the amount and reference with the receiving bank account. A screenshot alone does not confirm payment.</p>}
                    <button className="review-approve" onClick={() => confirmation.current.showModal()}>{free ? 'Approve registration' : 'Mark payment verified'}</button>
                    <dialog className="review-check" ref={confirmation} aria-labelledby="confirm-payment"
                        onCancel={e => { e.stopPropagation(); if (saving) e.preventDefault() }}>
                        <strong id="confirm-payment">{free ? 'Approve this free registration?' : 'Confirm receipt of ₹' + reg.amountDue + '?'}</strong>
                        {!free && <p>UPI reference {reg.transactionId}</p>}
                        <p>This unlocks acknowledgements for {members.length} {members.length === 1 ? 'attendee' : 'attendees'}. Email is sent separately.</p>
                        <button disabled={saving} onClick={() => confirmation.current.close()}>Cancel</button>
                        <button className="review-approve" disabled={saving} onClick={approve}>{saving ? 'Saving…' : 'Confirm verification'}</button>
                    </dialog>
                </> : <p>{reg.paymentStatus === 'verified' ? 'Registration verified' : 'Legacy registration'}</p>}
                {error && <p role="alert">{error}</p>}
            </div>
        </div>
    </dialog>
}
