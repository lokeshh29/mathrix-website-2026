import { useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, CodeXml, Handshake, Images, Mail, Users } from 'lucide-react'
import { animate } from 'animejs'
import ScrollBar from './ScrollBar'
import './navigation.css'

const pages = [
  ['Home', '/'],
  ['Events', '/events', CodeXml],
  ['Sponsors', '/sponsors', Handshake],
  ['Members', '/members', Users],
  ['Gallery', '/gallery', Images],
  ['Contact', '/contact', Mail],
]

function PageLinks() {
  const { pathname } = useLocation()
  const schedule = /^\/schedule\/?$/i.test(pathname)
  const rail = useRef(null)
  const previous = useRef(null)

  useLayoutEffect(() => {
    const current = rail.current.querySelector('[aria-current]')
    const from = previous.current
    previous.current = current
    if (!from?.offsetWidth || !current?.offsetWidth || from === current ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const highlight = current.querySelector('.page-highlight')
    const slide = animate(highlight, {
      x: [from.offsetLeft - current.offsetLeft, 0],
      scaleX: [from.offsetWidth / current.offsetWidth, 1],
      ease: 'outQuart', duration: 380
    })
    return () => slide.revert()
  }, [pathname])

  return (
    <div className="page-links" ref={rail}>
      {pages.map(([label, path, Icon]) => (
        <Link key={path} to={path}
          aria-current={pathname.toLowerCase().replace(/\/$/, '') === path.replace(/\/$/, '') ? 'page'
            : schedule && path === '/events' ? 'location' : undefined}>
          <span aria-hidden="true" className="page-highlight" />
          {Icon && <Icon size={17} aria-hidden="true" />}
          {label}
        </Link>
      ))}
    </div>
  )
}

export default function Navbar({ scroller }) {
  const [signedIn, setSignedIn] = useState(!!sessionStorage.getItem('mathrixSession'))
  useLayoutEffect(() => {
    const update = () => setSignedIn(!!sessionStorage.getItem('mathrixSession'))
    window.addEventListener('mathrix-session', update)
    return () => window.removeEventListener('mathrix-session', update)
  }, [])
  return (
    <nav aria-label="Main">
      <div className="nav-row">
        <NavLink className="home-link" to="/" aria-label="Mathrix Home">
          <span className="brand-icon"><img src="/symbol.webp" alt="" /></span>
          <span className="brand">Mathrix</span>
        </NavLink>
        <PageLinks />
        <NavLink to="/register" className="register-direct">
          {signedIn ? 'My Events' : 'Register Now'} <ArrowUpRight size={16} aria-hidden="true" />
        </NavLink>
      </div>
      <ScrollBar scroller={scroller} />
    </nav>
  )
}
