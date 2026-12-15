import { useLayoutEffect, useRef } from 'react'

function limit() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}

export default function ScrollBar({ scroller }) {
  const bar = useRef(null)

  useLayoutEffect(() => {
    const node = bar.current
    function sync() {
      const max = limit()
      const progress = max ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      node.hidden = !max
      node.style.setProperty('--progress', progress)
      node.setAttribute('aria-valuenow', Math.round(progress * 100))
    }

    const observer = new ResizeObserver(sync)
    observer.observe(document.body)
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    sync()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
    }
  }, [])

  function seek(value) {
    const top = Math.round(Math.min(limit(), Math.max(0, value)))
    if (scroller.current) scroller.current.scrollTo(top, { immediate: true })
    else window.scrollTo({ top, behavior: 'instant' })
  }

  function drag(event) {
    const node = event.currentTarget
    if (!node.hasPointerCapture(event.pointerId)) return
    const { left, width } = node.getBoundingClientRect()
    seek((event.clientX - left) / width * limit())
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag(event)
  }

  function keyDown(event) {
    const page = window.innerHeight * .9
    const targets = {
      ArrowLeft: scrollY - 60, ArrowRight: scrollY + 60,
      ArrowUp: scrollY - 60, ArrowDown: scrollY + 60,
      PageUp: scrollY - page, PageDown: scrollY + page,
      Home: 0, End: limit()
    }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    seek(targets[event.key])
  }

  return (
    <div ref={bar} className="ruler" role="scrollbar" tabIndex={0}
      aria-label="Page scroll" aria-controls="root" aria-orientation="horizontal"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
      onPointerDown={start} onPointerMove={drag} onKeyDown={keyDown}>
      <span />
    </div>
  )
}
