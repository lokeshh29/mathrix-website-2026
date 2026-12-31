import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { scrollStops } from './scrollStops'

function limit() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}

// Divide each interval independently so a checkpoint always has clear space.
function progressDots(stops, width) {
  const dots = []
  const edges = [0, ...stops.map(stop => stop.percent), 100]
  for (let i = 1; i < edges.length; i++) {
    const start = edges[i - 1]
    const length = edges[i] - start
    const steps = Math.round(width * length / 100 / 9)
    for (let j = 1; j < steps; j++) dots.push((start + length * j / steps) / 100)
  }
  return dots
}

export default function ScrollBar({ scroller }) {
  const bar = useRef(null)
  const { pathname } = useLocation()
  const [checkpoints, setCheckpoints] = useState([])

  const [dots, setDots] = useState([])
  const [activeTop, setActiveTop] = useState(null)

  useLayoutEffect(() => {
    if (!checkpoints.length) return
    const width = bar.current.offsetWidth
    function highlight() {
      const progress = window.scrollY / Math.max(1, limit())
      const current = checkpoints.find(stop => Math.abs(stop.percent / 100 - progress) * width <= 6)
      setActiveTop(current?.top ?? null)
    }
    highlight()
    window.addEventListener('scroll', highlight, { passive: true })
    return () => window.removeEventListener('scroll', highlight)
  }, [checkpoints])

  useLayoutEffect(() => {
    const node = bar.current
    function sync() {
      const max = limit()
      const progress = max ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      node.hidden = !max
      node.style.setProperty('--progress', progress)
      node.setAttribute('aria-valuenow', Math.round(progress * 100))
    }

    const main = node.closest('[data-page]').querySelector('main')
    let frame
    function measure() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        sync()
        const stops = scrollStops(main, node, limit())
        setCheckpoints(stops)
        setDots(progressDots(stops, node.offsetWidth))
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    observer.observe(main)
    const changes = new MutationObserver(records => {
      if (records.some(record => record.attributeName !== 'class' ||
        record.target.matches('.photo-grid,.programme'))) measure()
    })
    if (pathname === '/') {
      changes.observe(main, { childList: true, subtree: true, attributeFilter: ['data-rest', 'class'] })
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', measure)
    document.fonts.addEventListener('loadingdone', measure)
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', measure)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      changes.disconnect()
      motion.removeEventListener('change', measure)
      document.fonts.removeEventListener('loadingdone', measure)
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', measure)
    }
  }, [pathname])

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
    const checkpoint = event.target.dataset.checkpoint
    if (checkpoint !== undefined) seek(Number(checkpoint))
    else drag(event)
  }

  function keyDown(event) {
    const page = window.innerHeight * .9
    const next = checkpoints.find(stop => stop.top > scrollY + 1)
    const previous = checkpoints.findLast(stop => stop.top < scrollY - 1)
    const targets = {
      ArrowLeft: scrollY - 60, ArrowRight: scrollY + 60,
      ArrowUp: scrollY - 60, ArrowDown: scrollY + 60,
      PageUp: previous?.top ?? scrollY - page, PageDown: next?.top ?? scrollY + page,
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
      <div className="ruler-dots" aria-hidden="true">
        {dots.map(position => <b key={position} style={{ '--position': position }} />)}
      </div>
      {pathname === '/' && checkpoints.map(({ top, label, percent, width }) => (
        <i key={top} aria-hidden="true" data-checkpoint={top} data-current={activeTop === top ? '' : undefined} title={label}
          style={{ left: percent + '%', width }} />
      ))}
      <span />
    </div>
  )
}
