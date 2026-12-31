import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { useChangeMotion } from './useChangeMotion'
import './dropdown.css'

export default function Dropdown({ label, value, options, onChange, placeholder, prefix, required = false }) {
  const id = useId()
  const trigger = useRef(null)
  const [active, setActive] = useState(null)
  const search = useRef({ text: '', time: 0 })
  const selected = options.findIndex(item => item.value === value)
  const open = active !== null
  const menu = useChangeMotion(open)
  const enabled = options.map((_, i) => i).filter(i => !options[i].disabled)
  const current = enabled.includes(selected) ? selected : enabled[0]

  useLayoutEffect(() => {
    if (!open) return
    const list = menu.current
    function position(event) {
      if (event?.target === list) return
      const rect = trigger.current.getBoundingClientRect()
      if (rect.bottom <= 0 || rect.top >= innerHeight) {
        setActive(null)
        return
      }
      const width = Math.min(innerWidth - 20, Math.max(220, rect.width))
      list.style.setProperty('width', width + 'px')
      const above = rect.top - 14
      const below = innerHeight - rect.bottom - 14
      const up = below < Math.min(list.scrollHeight, 288) && above > below
      Object.assign(list.style, {
        left: Math.max(10, Math.min(rect.left, innerWidth - width - 10)) + 'px',
        maxHeight: Math.min(288, up ? above : below) + 'px',
        top: up ? 'auto' : rect.bottom + 5 + 'px',
        bottom: up ? innerHeight - rect.top + 5 + 'px' : 'auto',
      })
    }
    function outside(e) {
      if (!list.contains(e.target) && !trigger.current.contains(e.target)) setActive(null)
    }
    position()
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open, menu])

  useLayoutEffect(() => {
    if (!open) return
    const list = menu.current
    const item = list.children[active]
    if (!item) return
    if (item.offsetTop < list.scrollTop) list.scrollTo(0, item.offsetTop)
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTo(0, item.offsetTop + item.offsetHeight - list.clientHeight)
  }, [active, open, menu])

  function choose(index) {
    if (!enabled.includes(index)) return
    onChange(options[index].value)
    setActive(null)
    trigger.current.focus({ preventScroll: true })
  }

  function keyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const pos = enabled.indexOf(active)
    switch (e.key) {
      case 'Escape':
        if (!open) return
        setActive(null)
        break
      case 'Enter':
      case ' ':
        if (open) choose(active)
        else setActive(current)
        break
      case 'ArrowDown': setActive(open ? enabled[Math.min(enabled.length - 1, pos + 1)] : current); break
      case 'ArrowUp': setActive(open ? enabled[Math.max(0, pos - 1)] : selected < 0 ? enabled.at(-1) : current); break
      case 'Home': setActive(enabled[0]); break
      case 'End': setActive(enabled.at(-1)); break
      case 'Tab':
        if (open) choose(active)
        return
      default: {
        if (e.key.length !== 1) return
        const text = (e.timeStamp - search.current.time < 650 ? search.current.text : '') + e.key.toLowerCase()
        search.current = { text, time: e.timeStamp }
        const match = enabled.find(i => options[i].label.toLowerCase().startsWith(text))
        if (match !== undefined) setActive(match)
      }
    }
    e.preventDefault()
  }

  return <>
    <button type="button" ref={trigger} className="mx-choice" role="combobox"
      aria-label={label} aria-required={required} aria-expanded={open}
      aria-controls={open ? id : undefined} aria-activedescendant={open ? id + active : undefined}
      disabled={!enabled.length} onKeyDown={keyDown} onBlur={() => setActive(null)}
      onClick={e => {
        e.currentTarget.focus({ preventScroll: true })
        setActive(open ? null : current)
      }}>
      {prefix}
      <span>{(!value && placeholder) ? placeholder : options[selected]?.label ?? placeholder}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && createPortal(<div id={id} ref={menu} role="listbox" aria-label={label} className="mx-options"
      data-lenis-prevent onMouseDown={e => e.preventDefault()}>
      {options.map((item, i) =>
        <div role="option" key={item.value} id={id + i} aria-selected={i === selected}
          aria-disabled={!!item.disabled} data-active={i === active}
          onClick={() => choose(i)}>
          <span>{item.label}</span>
          {item.note && <small>{item.note}</small>}
          {i === selected && <Check size={16} aria-hidden="true"/>}
        </div>)}
    </div>, document.body)}
  </>
}
