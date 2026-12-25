import { useLayoutEffect, useRef } from 'react'
import { animate } from 'animejs'

// Animate only the changing surface. Leave layout, focus and scroll positions intact.
export function useChangeMotion(value, { enter = false, distance = 5 } = {}) {
  const ref = useRef(null)
  const last = useRef(value)
  useLayoutEffect(() => {
    const changed = last.current !== value
    last.current = value
    const node = ref.current
    if (!node || (!enter && !changed) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const motion = animate(node, {
      opacity: [0.4, 1],
      ...(distance && { translateY: [distance, 0] }),
      duration: 185,
      ease: 'outCubic',
      onComplete: animation => animation.revert(),
    })
    return () => motion.revert()
  }, [value, enter, distance])
  return ref
}

// Move the highlight independently so the tab labels stay still.
export function useTabHighlight(value) {
  const group = useRef(null)
  const previous = useRef(null)
  useLayoutEffect(() => {
    const active = group.current?.querySelector('[aria-pressed="true"]')
    const from = previous.current
    previous.current = active
    if (!active || !from?.isConnected || active === from ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = from.getBoundingClientRect()
    const end = active.getBoundingClientRect()
    const slide = animate(active, {
      '--tab-offset': [start.left - end.left + 'px', '0px'],
      '--tab-width': [start.width + 'px', end.width + 'px'],
      duration: 220, ease: 'outCubic',
      onComplete: animation => animation.revert(),
    })
    return () => slide.revert()
  }, [value])
  return group
}
