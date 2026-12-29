import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { studio } from '../config/studio'
import { usePhotos, usePublicCatalog, useStudioProfile } from '../photos/PhotoCatalog'
import { ResponsivePhoto } from './ResponsivePhoto'

export function Wordmark() {
  const profile = useStudioProfile()
  const [logo] = usePhotos('studio-logo')
  const [missing, setMissing] = useState('')
  return <Link className="wordmark" to="/" aria-label={profile.name + ' home'}>
    {logo && missing !== logo.src
      ? <img className="site-logo" src={logo.small ?? logo.src} width={logo.width} height={logo.height} alt="" onError={() => setMissing(logo.src)} />
      : profile.name === studio.name ? <><span>Anitha <i>Studio</i></span></> : <span className="custom-wordmark">{profile.name}</span>}
  </Link>
}

export function Navbar() {
  const { events, settings } = usePublicCatalog()
  const [hero] = usePhotos('home-hero')
  const [studioPhoto] = usePhotos('about-studio')
  const [highlight] = usePhotos('home-highlights')
  const { pathname, hash } = useLocation()
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [selected, setSelected] = useState('/portfolio')
  const drawer = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const returnFocus = useRef(true)
  const cover = events.find(event => event.cover)?.cover
  const items = [
    { to: '/', label: 'Home', photo: hero },
    { to: '/portfolio', label: 'Collections', photo: cover },
    ...(settings.films?.length ? [{ to: '/films', label: 'Films', photo: highlight }] : []),
    { to: '/about', label: 'The studio', photo: studioPhoto },
    { to: '/contact', label: 'Enquire', photo: highlight },
  ]
  const active = items.find(item => item.to === selected)
  const preview = active?.photo ?? cover ?? hero

  function close(restore = true) {
    if (!drawer.current?.open) return
    returnFocus.current = restore
    window.clearTimeout(timer.current)
    if (!restore || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawer.current.close()
      return
    }
    setClosing(true)
    timer.current = window.setTimeout(() => drawer.current?.close(), 310)
  }

  useEffect(() => {
    if (drawer.current?.open) {
      returnFocus.current = false
      window.clearTimeout(timer.current)
      drawer.current.close()
    }
  }, [pathname, hash])

  useEffect(() => {
    if (!open) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = before; window.clearTimeout(timer.current) }
  }, [open])

  return <>
    <header className="press-header" data-cinema={pathname === '/'}>
      <div className="press-frame press-header-inner">
        <button ref={toggle} className="press-menu-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="editorial-menu"
          onClick={() => { setSelected('/portfolio'); returnFocus.current = true; drawer.current?.showModal(); setOpen(true) }}>
          <span className="press-menu-lines" aria-hidden="true"><i /><i /></span> Menu
        </button>
        <Wordmark />
        <Link to="/contact#booking" className="press-link press-enquire">Enquire <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </header>
    <dialog className={closing ? 'press-menu is-closing' : 'press-menu'} id="editorial-menu" ref={drawer} aria-label="Studio menu"
      onClose={() => { setOpen(false); setClosing(false); if (returnFocus.current) toggle.current?.focus() }}
      onCancel={event => { event.preventDefault(); close() }}>
      <div className="press-menu-bar press-frame">
        <span>{settings.profile.name}</span>
        <button type="button" autoFocus onClick={() => close()}><X size={21} aria-hidden="true" /> Close</button>
      </div>
      <div className="press-menu-content press-frame">
        <nav aria-label="Main navigation">
          {items.map((item, index) => <NavLink key={item.to} to={item.to} end={item.to === '/'} style={{ animationDelay: index * 55 + 'ms' }}
            onFocus={() => setSelected(item.to)} onPointerEnter={() => setSelected(item.to)} onClick={() => close(false)}>
            <span>{item.label}</span><ArrowUpRight size={24} aria-hidden="true" />
          </NavLink>)}
          <Link className="press-menu-client" to="/client" onClick={() => close(false)}>Client gallery <ArrowUpRight size={14} /></Link>
        </nav>
        {open && preview && <figure className="press-menu-preview" key={preview.src}>
          <ResponsivePhoto photo={preview} sizes="40vw" />
          <figcaption>{active?.label}</figcaption>
        </figure>}
      </div>
    </dialog>
  </>
}
