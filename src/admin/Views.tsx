import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, CheckCircle2, CloudUpload, FileText, Image, Images, Lock, Search, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import type { MediaItem, Overview, StudioSettings } from '../config/cms'
import { defaultProfile, type StudioProfile } from '../config/studio'
import type { PhotoEntry } from '../config/photoCatalog'
import { Feedback, Heading, Loading } from './AdminLayout'
import { CreateLink } from './Events'
import { PhotoBoard } from './PhotoBoard'
import { api, payload, reason, useRecord } from './api'

function sourceLink(section: string) {
  if (section === 'home-hero') return '/admin/slides'
  if (section === 'home-highlights') return '/admin/highlights'
  if (section === 'home-enquiry') return '/admin/homepage/enquiry'
  if (section === 'studio-logo') return '/admin/studio'
  if (section.startsWith('about-')) return '/admin/studio'
  return '/admin/events/' + section.replace(/-(?:gallery|cover)$/, '')
}

export function Dashboard() {
  const { data, error, reload } = useRecord<Overview>('/overview')
  const published = data?.events.filter(event => event.status === 'published').length
  const stats = data && [
    { label: 'Total events', value: data.events.length, icon: CalendarDays },
    { label: 'Total photographs', value: data.totalPhotos, icon: Image },
    { label: 'Published galleries', value: published, icon: CheckCircle2 },
    { label: 'Draft galleries', value: data.events.filter(event => event.status === 'draft').length, icon: FileText },
    { label: 'Private galleries', value: data.events.filter(event => event.status === 'private').length, icon: FileText },
    { label: 'Homepage slides', value: data.slideCount, icon: Images },
  ]
  return <>
    <Heading title="Dashboard" description="Manage your studio’s photographs and public galleries."><CreateLink /></Heading>
    {!data && <Loading error={error} retry={reload} />}
    {stats && <div className="cms-stats">{stats.map(({ label, value, icon: Icon }) => <div key={label}>
      <Icon size={21} /><span>{label}</span><strong>{value?.toLocaleString('en-IN')}</strong>
    </div>)}</div>}
    <div className="cms-dashboard-grid">
      <section className="cms-box cms-quick"><h2>Quick actions</h2>
        <Link to="/admin/events/new"><CalendarDays size={18} /> Create new event <ArrowRight size={16} /></Link>
        <Link to="/admin/events"><CloudUpload size={18} /> Upload photographs <ArrowRight size={16} /></Link>
        <Link to="/admin/slides"><Images size={18} /> Manage slideshow <ArrowRight size={16} /></Link>
        <Link to="/admin/events/new?visibility=private"><Lock size={18} /> Create private gallery <ArrowRight size={16} /></Link>
        <Link to="/admin/studio"><Users size={18} /> Edit studio details <ArrowRight size={16} /></Link>
      </section>
      <section className="cms-box"><div className="cms-event-meta"><h2>Recent uploads</h2><Link className="cms-link" to="/admin/media">View library <ArrowRight size={16} /></Link></div>
        {data && !data.recent.length && <p className="cms-empty">New uploads will appear here.</p>}
        <div className="cms-recent">{data?.recent.map(item => <Link key={item.photo.id} to={sourceLink(item.section)} title={item.label}>
          <ResponsivePhoto photo={item.photo} variant="thumbnail" sizes="210px" />
        </Link>)}</div>
      </section>
    </div>
  </>
}

export function HomepagePhotos({ slides }: { slides: boolean }) {
  const { data } = useRecord<Overview>('/overview')
  return <><Link className="cms-back" to="/admin/homepage">Homepage Manager</Link>
    <Heading title={slides ? 'Homepage slideshow' : 'Selected Photographs'}
    description={slides ? 'Choose featured photographs, write captions, and link slides to published collections.' : 'Upload and arrange the photographs in the homepage strip.'} />
    <section className="cms-box"><PhotoBoard key={String(slides)} section={slides ? 'home-hero' : 'home-highlights'} slides={slides} events={data?.events.filter(event => event.status === 'published')} /></section></>
}

export function StudioPhotos() {
  return <><Settings studio />
    <div className="cms-studio-grid cms-upload-anchor" id="studio-photos" tabIndex={-1}>
      <section className="cms-box"><h2>Studio photograph</h2><PhotoBoard section="about-studio" single /></section>
      <section className="cms-box"><h2>Photographer or team</h2><PhotoBoard section="about-team" single /></section>
    </div></>
}

export function MediaLibrary() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [current, setCurrent] = useState<PhotoEntry>()
  const dialog = useRef<HTMLDialogElement>(null)
  const { data, error, reload } = useRecord<{ total: number; items: MediaItem[] }>('/library?q=' + encodeURIComponent(filter) + '&page=' + page)
  return <>
    <Heading title="Media Library" description="Browse photographs across galleries, homepage sections, and the About page." />
    <form className="cms-filters" onSubmit={event => { event.preventDefault(); setFilter(query); setPage(1) }}>
      <label className="cms-search"><Search size={18} /><input aria-label="Search photographs" placeholder="Search photographs" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <button className="cms-button" type="submit">Search</button>
      {filter && <button className="cms-button" type="button" onClick={() => { setQuery(''); setFilter(''); setPage(1) }}>Clear search</button>}
    </form>
    {!data && <Loading error={error} retry={reload} />}
    {data && !data.total && <p className="cms-box cms-empty">No matching photographs.</p>}
    <div className="cms-media-grid">{data?.items.map(item => <article key={item.photo.id} className="cms-photo-card">
      <button className="cms-photo-preview" type="button" aria-label={`Preview ${item.photo.alt}`} onClick={() => { setCurrent(item.photo); dialog.current?.showModal() }}>
        <ResponsivePhoto photo={item.photo} variant="thumbnail" sizes="(max-width: 600px) 45vw, 220px" />
      </button>
      <div className="cms-photo-detail"><p>{item.photo.alt}</p><Link className="cms-link" to={sourceLink(item.section)}>{item.label}<ArrowRight size={14} /></Link></div>
    </article>)}</div>
    {data && data.total > 36 && <div className="cms-row cms-pagination"><button className="cms-button" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {Math.ceil(data.total / 36)}</span>
      <button className="cms-button" type="button" disabled={page * 36 >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>}
    <dialog className="cms-preview" ref={dialog} aria-label="Photograph preview" onClose={() => setCurrent(undefined)}>
      <button className="cms-button" type="button" autoFocus onClick={() => dialog.current?.close()}>Close preview</button>
      {current && <img src={current.src} alt={current.alt} />}
    </dialog>
  </>
}

const businessFields: { key: keyof StudioProfile; label: string; type?: 'tel' | 'url'; limit: number; required?: boolean }[] = [
  { key: 'name', label: 'Studio name', limit: 100, required: true },
  { key: 'phone', label: 'Phone number', type: 'tel', limit: 32, required: true },
  { key: 'whatsapp', label: 'WhatsApp number with country code', type: 'tel', limit: 32, required: true },
  { key: 'instagram', label: 'Instagram URL', type: 'url', limit: 500 },
  { key: 'street', label: 'Street address', limit: 240, required: true },
  { key: 'locality', label: 'Locality and city', limit: 96, required: true },
  { key: 'region', label: 'State', limit: 96 },
  { key: 'postalCode', label: 'Postal code', limit: 24 },
  { key: 'maps', label: 'Google Maps URL', type: 'url', limit: 500 },
]

export function Settings({ studio = false }: { studio?: boolean }) {
  const record = useRecord<Overview>('/overview')
  const [settings, setSettings] = useState<StudioSettings>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const value = settings ?? record.data?.settings
  const profile = value?.profile ?? defaultProfile

  function edit(key: keyof StudioProfile, text: string) {
    if (value) setSettings({ ...value, profile: { ...profile, [key]: text } })
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setError(''); setNotice('')
    try {
      if (!value) return
      const update = studio ? { profile } : { slideSeconds: value.slideSeconds, featuredCount: value.featuredCount }
      const result = await api<{ settings: StudioSettings }>('/settings', payload('PATCH', update))
      if (record.data) record.setData({ ...record.data, settings: result.settings })
      setSettings(undefined)
      setNotice(studio ? 'Studio details saved.' : 'Website settings saved.')
    } catch (error) { setError(reason(error)) }
    finally { setBusy(false) }
  }

  return <>
    <Heading title={studio ? 'Studio Details' : 'Website Settings'} description={studio ? 'Manage your logo, contact information, and About page content.' : 'Set the slideshow timing and number of featured collections.'} />
    {!value ? <Loading error={record.error} retry={record.reload} /> : <div className={studio ? 'cms-settings-layout' : 'cms-site-settings'}>
      {studio && <section className="cms-box cms-settings-logo">
        <h2>Studio logo</h2>
        <p>Upload a logo for the website header and footer. A transparent WebP or PNG works well.</p>
        <PhotoBoard section="studio-logo" single />
      </section>}
      <form className="cms-box cms-event-form cms-settings-form" onSubmit={save}>
        {studio ? <>
        <h2>Contact information</h2>
        <div className="cms-settings-fields">
          {businessFields.map(({ key, label, type, required, limit }) => <label key={key}>{label}
            <input value={profile[key]} type={type ?? 'text'} required={required} maxLength={limit}
              onChange={event => edit(key, event.target.value)} />
          </label>)}
        </div>
        <h2>About page</h2>
        <label>Studio introduction<textarea rows={4} value={profile.introduction} required maxLength={1800}
          onChange={event => edit('introduction', event.target.value)} /></label>
        <label>Our approach<textarea rows={4} value={profile.approach} maxLength={1800}
          onChange={event => edit('approach', event.target.value)} /></label>
        <Link className="cms-link" to="#studio-photos">Manage studio and team photos <ArrowRight size={15} /></Link>
        </> : <>
        <h2>Homepage display</h2>
        <div className="cms-settings-fields">
          <label>Seconds per homepage slide<input type="number" min={3} max={15} step=".5" required value={Number.isFinite(value.slideSeconds) ? value.slideSeconds : ''}
            onChange={event => setSettings({ ...value, slideSeconds: event.target.valueAsNumber })} /></label>
          <label>Featured collections<input type="number" min={1} max={8} required value={Number.isFinite(value.featuredCount) ? value.featuredCount : ''}
            onChange={event => setSettings({ ...value, featuredCount: event.target.valueAsNumber })} /></label>
        </div>
        <Link className="cms-link" to="/admin/homepage">Manage homepage visibility <ArrowRight size={15} /></Link>
        </>}
        <Feedback error={error} notice={notice} />
        <div className="cms-row">
          <button className="cms-button primary" type="submit" disabled={busy || !settings}>{busy ? 'Saving…' : 'Save settings'}</button>
          {settings && <button className="cms-button" type="button" disabled={busy} onClick={() => { setSettings(undefined); setError('') }}>Discard changes</button>}
        </div>
      </form>
    </div>}
  </>
}
