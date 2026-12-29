import { useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { studio } from '../config/studio'
import { usePhotos, usePublicCatalog, useStudioProfile } from '../photos/PhotoCatalog'

const navItems = [
  { to: '/', label: 'Home' }, { to: '/portfolio', label: 'Portfolio' },
  { to: '/about', label: 'About' }, { to: '/contact', label: 'Contact' },
]

export function Wordmark() {
  const profile = useStudioProfile()
  const [logo] = usePhotos('studio-logo')
  const [missing, setMissing] = useState('')
  return <Link className="wordmark" to="/" aria-label={`${profile.name} home`}>
    {logo && missing !== logo.src ? <img className="site-logo" src={logo.small ?? logo.src} width={logo.width} height={logo.height} alt="" onError={() => setMissing(logo.src)} /> : profile.name === studio.name ? <><span>{studio.wordmark.primary}<span className="wordmark-dot">.</span></span><small>{studio.wordmark.secondary}</small></> : <span className="custom-wordmark">{profile.name}</span>}
  </Link>
}

export function Navbar({ overlay }: { overlay: boolean }) {
  const { settings } = usePublicCatalog()
  const items = settings.films?.length ? [...navItems.slice(0, 2), { to: '/films', label: 'Films' }, ...navItems.slice(2)] : navItems
  const { pathname, hash } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const locationKey = pathname + hash
  const open = menu === locationKey
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 28)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <header className={`site-header ${!overlay || scrolled || open ? 'solid' : ''}`}
      onKeyDown={event => { if (open && event.key === 'Escape') { setMenu(null); toggle.current?.focus() } }}>
      <div className="nav-inner">
        <Wordmark />
        <button ref={toggle} className="nav-toggle icon-button" type="button" aria-expanded={open} aria-controls="main-navigation"
          aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setMenu(open ? null : locationKey)}>
          {open ? <X size={23} /> : <Menu size={24} />}
        </button>
        <nav id="main-navigation" aria-label="Main navigation" className={open ? 'is-open' : ''}>
          {items.map(({ to, label }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenu(null)}>{label}</NavLink>
          ))}
          <Link className="button nav-book mobile-book" to="/contact#booking" onClick={() => setMenu(null)}>Book Now <ArrowDownRight size={15} /></Link>
        </nav>
        <Link className="button nav-book desktop-book" to="/contact#booking">Book Now <ArrowUpRight size={15} /></Link>
      </div>
    </header>
  )
}


