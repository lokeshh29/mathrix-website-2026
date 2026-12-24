import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ label, onClose, children, className }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog ref={ref} className={className} aria-label={label} data-lenis-prevent
      onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      {children}
    </dialog>, document.body
  )
}
