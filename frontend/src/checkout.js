export const apiBase = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')).replace(/\/$/, '')
export const money = paise => new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', minimumFractionDigits: 0}).format(paise / 100)

export function saveToken(value) {
  if (value) sessionStorage.setItem('mathrixSession', value)
  else sessionStorage.removeItem('mathrixSession')
  window.dispatchEvent(new Event('mathrix-session'))
}

export async function api(path, body, options = {}) {
  const token = sessionStorage.getItem('mathrixSession')
  const response = await fetch(apiBase + '/api' + path, {
    method: options.method || (body ? 'POST' : 'GET'),
    headers: {
      ...(body && {'Content-Type': 'application/json'}),
      ...(token && {Authorization: 'Bearer ' + token}),
      ...options.headers,
    },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) {
    if (response.status === 401 && !options.headers) saveToken(null)
    const data = await response.json().catch(() => ({}))
    throw new Error(typeof data.detail === 'string' ? data.detail : data.detail?.[0]?.msg || 'Please try again.')
  }
  return options.file ? response.blob() : response.json()
}

export async function download(entry, kind) {
  const path = entry.mathrixId ? '/me/legacy/' + encodeURIComponent(entry.mathrixId) + '/ticket'
    : '/enrollments/' + entry._id + '/documents/' + kind
  const file = await api(path, null, {file: true})
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = kind + '-' + (entry.mathrixId || entry.eventId) + '.pdf'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

export async function openCheckout(order, student) {
  if (!window.Razorpay) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = resolve
      script.onerror = () => reject(new Error('Checkout could not load. Check your connection and retry.'))
      document.head.appendChild(script)
    })
  }
  return new Promise(resolve => {
    const checkout = new window.Razorpay({
      key: order.keyId, order_id: order.orderId, amount: order.amount, currency: 'INR',
      name: 'Mathrix', description: order.eventName,
      prefill: {name: student.fullName, email: student.email, contact: student.phone},
      theme: {color: '#394a24'},
      handler: resolve,
      modal: {ondismiss: () => resolve(null)},
    })
    checkout.open()
  })
}
