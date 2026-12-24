import { useLayoutEffect } from 'react'
import { animate, stagger } from 'animejs'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

function startMotion(scroller) {
  const lenis = new Lenis({ autoRaf: true, lerp: 0.14, allowNestedScroll: true })
  scroller.current = lenis
  const ticker = document.querySelector('.ticker')
  const marquee = animate(ticker, {
    x: [0, '-50%'], duration: 30000, loop: true, ease: 'linear'
  })
  const running = new Map()
  function play(node, options) {
    running.get(node)?.cancel()
    running.set(node, animate(node, {
      ...options, onComplete: () => running.delete(node)
    }))
  }

  const pending = new Set()
  const reveals = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).map(entry => entry.target)
    if (!visible.length) return
    visible.forEach(node => {
      reveals.unobserve(node)
      pending.delete(node)
      node.style.opacity = ''
    })
    const delay = stagger(65)
    visible.forEach((node, i) => {
      if (node.matches('[data-draw]')) {
        play(node, { strokeDashoffset: [1, 0], duration: 1500, ease: 'outQuad' })
      } else {
        play(node, {
          opacity: [0, 1], y: [16, 0], duration: 550,
          delay: delay(node, Math.min(i, 5), visible.length), ease: 'outCubic'
        })
      }
    })
  })
  const selector = '[data-reveal], [data-draw], .loading-spin'
  function register(node) {
    if (node.matches('.loading-spin')) {
      play(node, { rotate: 360, loop: true, duration: 900, ease: 'linear' })
    } else {
      pending.add(node)
      node.style.opacity = '0'
      reveals.observe(node)
    }
  }
  function cleanup(node) {
    reveals.unobserve(node)
    if (pending.delete(node)) node.style.opacity = ''
    running.get(node)?.revert()
    running.delete(node)
  }
  document.querySelectorAll(selector).forEach(register)
  const changes = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target.matches('.loading-spin')) register(record.target)
        else if (record.oldValue?.includes('loading-spin')) cleanup(record.target)
        continue
      }
      for (const [nodes, handle] of [[record.removedNodes, cleanup], [record.addedNodes, register]]) {
        nodes.forEach(node => {
          if (node.nodeType !== 1) return
          if (node.matches(selector)) handle(node)
          node.querySelectorAll(selector).forEach(handle)
        })
      }
    }
  })
  changes.observe(document.getElementById('root'), {
    subtree: true, childList: true, attributeFilter: ['class'], attributeOldValue: true
  })

  function lift(event) {
    const card = event.target.closest('.glass-card.group')
    if (!card || card.contains(event.relatedTarget) || event.pointerType === 'touch') return
    play(card, { opacity: 1, y: event.type === 'pointerover' ? -7 : 0, duration: 260, ease: 'outQuad' })
  }
  document.addEventListener('pointerover', lift)
  document.addEventListener('pointerout', lift)
  return () => {
    document.removeEventListener('pointerover', lift)
    document.removeEventListener('pointerout', lift)
    changes.disconnect()
    reveals.disconnect()
    pending.forEach(node => { node.style.opacity = '' })
    running.forEach(animation => animation.revert())
    marquee.revert()
    scroller.current = null
    lenis.destroy()
  }
}

export default function MotionProvider({ children, scroller, nativeScroll }) {
  useLayoutEffect(() => {
    if (nativeScroll) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let dispose
    function update() {
      dispose?.()
      dispose = preference.matches ? undefined : startMotion(scroller)
    }
    update()
    preference.addEventListener('change', update)
    return () => {
      preference.removeEventListener('change', update)
      dispose?.()
    }
  }, [scroller, nativeScroll])
  return children
}
