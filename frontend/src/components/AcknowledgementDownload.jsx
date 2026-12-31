import { useState } from 'react'
import { Download } from 'lucide-react'
import { apiBase } from '../api'

export default function AcknowledgementDownload({ mid }) {
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    async function download() {
        setBusy(true)
        setError('')
        try {
            const response = await fetch(apiBase + '/acknowledgements/download', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mid }),
            })
            if (!response.ok) {
                const result = await response.json()
                throw new Error(result.detail || 'Please retry.')
            }
            const link = document.createElement('a')
            link.href = URL.createObjectURL(await response.blob())
            link.download = `Mathrix_Acknowledgement_${mid}.pdf`
            link.click()
            setTimeout(() => URL.revokeObjectURL(link.href), 30000)
        } catch (err) {
            setError(err.message)
        } finally {
            setBusy(false)
        }
    }

    return <div>
        <button type="button" className="signup-action" disabled={busy} onClick={download}
            aria-label={`Download acknowledgement PDF for MID ${mid}`}>
            <Download size={17} /> {busy ? 'Downloading...' : 'Download PDF'}
        </button>
        {error && <p role="alert">{error}</p>}
    </div>
}
