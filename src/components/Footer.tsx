import { ArrowUpRight, Camera, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { demoContactEnabled, phoneHref, whatsappUrl } from '../config/studio'
import { useHasSamplePhotos, useStudioProfile } from '../photos/PhotoCatalog'
import { Wordmark } from './Navbar'

export function StudioAddress() {
  const studio = useStudioProfile()
  return <address>{studio.street}<br />{studio.locality}, {studio.region} {studio.postalCode}</address>
}

export function ContactLinks() {
  const studio = useStudioProfile()
  return <div className="contact-links">
    {demoContactEnabled ? <>
      <p><Phone size={18} /> {studio.phone} (demo)</p>
      <Link to="/contact#booking"><MessageCircle size={18} /> WhatsApp demo · +1 (202) 555-0148 <ArrowUpRight size={13} /></Link>
    </> : <>
      <a href={phoneHref(studio.phone)}><Phone size={18} /> {studio.phone}</a>
      <a href={whatsappUrl('', studio.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp enquiry <ArrowUpRight size={13} /></a>
    </>}
    {studio.instagram && <a href={studio.instagram} target="_blank" rel="noreferrer"><Camera size={18} /> Instagram <ArrowUpRight size={13} /></a>}
    {studio.maps && <a href={studio.maps} target="_blank" rel="noreferrer"><MapPin size={18} /> Get directions <ArrowUpRight size={13} /></a>}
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
  const hasPlaceholderPhotos = useHasSamplePhotos()
  return <footer className="footer">
    <div className="frame">
      <div className="footer-grid">
        <div><Wordmark /><p className="footer-location">Photography studio in {studio.locality}</p></div>
        <div><h2>Visit the studio</h2><StudioAddress /></div>
        <div><h2>Get in touch</h2><ContactLinks /></div>
      </div>
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} {studio.name}</p>
        {hasPlaceholderPhotos && <p>Sample imagery for preview. Client photographs will be added later.</p>}
        <Link to="/portfolio">Portfolio <ArrowUpRight size={13} /></Link>
      </div>
    </div>
  </footer>
}



