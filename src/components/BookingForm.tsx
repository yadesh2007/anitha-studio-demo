import { useState, type FormEvent } from 'react'
import { ArrowUpRight, MessageCircle } from 'lucide-react'
import { useOccasions, useStudioProfile } from '../photos/PhotoCatalog'
import { demoContactEnabled, whatsappUrl } from '../config/studio'

function localToday() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export function BookingForm() {
  const studio = useStudioProfile()
  const occasions = useOccasions()
  const [prepared, setPrepared] = useState('')
  const [phoneError, setPhoneError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    const mobile = field('mobile')
    const digits = mobile.replace(/\D/g, '')
    if (!/^\+?[\d\s()-]+$/.test(mobile) || digits.length < 10 || digits.length > 15) {
      setPhoneError('Enter a mobile number with 10 to 15 digits.')
      event.currentTarget.querySelector<HTMLInputElement>('#enquiry-mobile')?.focus()
      return
    }

    const date = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(field('date')))
    const message = [
      `Hello ${studio.name}, I’d like to enquire about photography.`,
      '', `Name: ${field('name')}`, `Mobile: ${mobile}`, `Occasion: ${field('occasion')}`,
      `Event date: ${date}`, `Event location: ${field('location')}`,
      field('details') && `Additional requirements: ${field('details')}`,
    ].filter((line, i) => line || i === 1).join('\n')
    if (demoContactEnabled) {
      setPrepared(message)
      return
    }
    const link = whatsappUrl(message, studio.whatsapp)
    setPrepared(link)
    window.open(link, '_blank', 'noopener,noreferrer')
  }

  return <form className="booking-form" onSubmit={handleSubmit} onChange={() => { if (prepared) setPrepared('') }}>
    <div className="form-grid">
      <label>Your name<input name="name" autoComplete="name" placeholder="Full name" required pattern=".*\S.*" maxLength={100} /></label>
      <label>Mobile number<input id="enquiry-mobile" name="mobile" type="tel" autoComplete="tel" inputMode="tel" maxLength={24}
        placeholder="+91" required aria-invalid={Boolean(phoneError)} aria-describedby={phoneError ? 'mobile-error' : undefined}
        onChange={() => setPhoneError('')} />{phoneError && <span className="form-error" id="mobile-error" role="alert">{phoneError}</span>}</label>
      <div><label htmlFor="enquiry-occasion">Occasion</label><select id="enquiry-occasion" name="occasion" defaultValue="" required>
        <option value="" disabled>Select an occasion</option>
        {occasions.map(item => <option key={item.slug}>{item.name}</option>)}
        <option>Other occasion</option>
      </select></div>
      <label>Event date<input name="date" type="date" min={localToday()} required /></label>
      <label className="field-wide">Event location<input name="location" placeholder="Venue or city" required pattern=".*\S.*" maxLength={160} /></label>
      <label className="field-wide">Additional requirements <span className="optional">(optional)</span>
        <textarea name="details" rows={4} placeholder="Tell us a little about your plans" maxLength={1200} /></label>
    </div>
    <button type="submit" className="button button-dark"><MessageCircle size={17} /> {demoContactEnabled ? 'Preview WhatsApp enquiry' : 'Continue on WhatsApp'} <ArrowUpRight size={16} /></button>
    <p className="form-note">{demoContactEnabled ? 'Demo mode. Use sample details to preview the message on this page.' : 'You can review and send your enquiry in WhatsApp.'}</p>
    {prepared && (demoContactEnabled
      ? <div role="status"><p className="form-note">WhatsApp message preview</p><p className="enquiry-preview">{prepared}</p></div>
      : <p className="form-note" role="status">Your message is ready. <a href={prepared} target="_blank" rel="noreferrer">Open WhatsApp</a> if it didn’t open.</p>)}
  </form>
}



