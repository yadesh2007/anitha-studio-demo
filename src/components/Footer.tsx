import { ArrowUp, ArrowUpRight, Camera, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { demoContactEnabled, phoneHref, whatsappUrl } from '../config/studio'
import { useHasSamplePhotos, usePublicCatalog, useStudioProfile } from '../photos/PhotoCatalog'
import { Wordmark } from './Navbar'

export function StudioAddress() {
  const studio = useStudioProfile()
  return <address>{studio.street}<br />{studio.locality}, {studio.region} {studio.postalCode}</address>
}

export function ContactLinks({ inFooter = false }: { inFooter?: boolean }) {
  const studio = useStudioProfile()
  return <div className="contact-links">
    {demoContactEnabled ? <>
      {!inFooter && <p><Phone size={18} /> {studio.phone} (demo)</p>}
      <Link to="/contact#booking"><MessageCircle size={18} aria-hidden="true" /> Preview WhatsApp enquiry <ArrowUpRight size={13} aria-hidden="true" /></Link>
    </> : <>
      <a href={phoneHref(studio.phone)}><Phone size={18} /> {studio.phone}</a>
      <a href={whatsappUrl('', studio.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp enquiry <ArrowUpRight size={13} /></a>
    </>}
    {studio.instagram && <a href={studio.instagram} target="_blank" rel="noreferrer"><Camera size={18} /> Instagram <ArrowUpRight size={13} /></a>}
    {!inFooter && studio.maps && <a href={studio.maps} target="_blank" rel="noreferrer"><MapPin size={18} /> Get directions <ArrowUpRight size={13} /></a>}
  </div>
}

export function WhatsAppButton() {
  const studio = useStudioProfile()
  const icon = <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true">
      <path d="M20.7 11.7a8.7 8.7 0 0 1-12.8 7.7L3 20.8l1.3-4.7a8.7 8.7 0 1 1 16.4-4.4Z" />
      <path d="m8.9 7.5 1.2 2.4-.9 1a6.6 6.6 0 0 0 3.9 3.7l.9-1 2.4 1c.4.2.2 1-.2 1.5-.6.7-1.7.8-2.5.6-3.4-.9-6-3.5-6.6-6.8-.2-1.1.1-2.3.9-2.5.4-.1.7-.2.9.1Z" strokeLinejoin="round" />
    </svg>
  return demoContactEnabled
    ? <Link className="whatsapp-float icon-button" to="/contact#booking" aria-label="Try the WhatsApp demo">{icon}</Link>
    : <a className="whatsapp-float icon-button" href={whatsappUrl('', studio.whatsapp)} target="_blank" rel="noreferrer" aria-label="Enquire on WhatsApp">{icon}</a>
}

export function Footer() {
  const studio = useStudioProfile()
  const { settings } = usePublicCatalog()
  const hasPlaceholderPhotos = useHasSamplePhotos()
  return <footer className="footer">
    <div className="press-frame">
      <div className="footer-grid">
        <div className="footer-brand"><Wordmark /></div>
        <nav className="footer-column" aria-label="Footer navigation">
          <h2>Explore</h2>
          <Link to="/">Home</Link>
          <Link to="/portfolio">Collections</Link>
          <Link to="/about">About the studio</Link>
          {!!settings.films?.length && <Link to="/films">Films & reels</Link>}
          <Link to="/contact">Contact</Link>
          <Link to="/client">Client gallery</Link>
        </nav>
        <div className="footer-column">
          <h2>Visit</h2>
          {demoContactEnabled ? <p>{studio.locality}</p> : <StudioAddress />}
          {studio.maps && <a href={studio.maps} target="_blank" rel="noreferrer"><MapPin size={15} aria-hidden="true" /> Get directions <ArrowUpRight size={13} aria-hidden="true" /></a>}
        </div>
        <div className="footer-column">
          <h2>Get in touch</h2>
          <ContactLinks inFooter />
        </div>
      </div>
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} {studio.name}</p>
        {hasPlaceholderPhotos && <p>Sample imagery for preview.</p>}
        <button type="button" className="footer-top" onClick={() => {
          document.querySelector<HTMLButtonElement>('.press-menu-trigger')?.focus({ preventScroll: true })
          window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
        }}>Back to top <ArrowUp size={15} aria-hidden="true" /></button>
      </div>
    </div>
  </footer>
}



