import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Eye, ListOrdered, MoreHorizontal, Plus, Search, Upload } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import { MasonryGallery } from '../components/Galleries'
import { coverId, galleryId, type EventSummary, type Overview, type StudioEvent } from '../config/cms'
import type { PhotoEntry } from '../config/photoCatalog'
import { api, moveItem, payload, reason, useRecord } from './api'
import { Feedback, Heading, Loading } from './AdminLayout'
import { PhotoBoard } from './PhotoBoard'
import { uploadPhoto } from './UploadQueue'

export const CreateLink = () => <Link className="cms-button primary" to="/admin/events/new"><Plus size={17} /> Create New Event</Link>
type EventDetails = Pick<StudioEvent, 'name' | 'description' | 'date' | 'status'>
const defaultDetails: EventDetails = { name: '', description: '', date: '', status: 'draft' }
const eventPath = (slug: string) => '/admin/events/' + slug

function Status({ status }: { status: StudioEvent['status'] }) {
  return <span className={`cms-status ${status}`}>{status === 'published' ? 'Published' : status === 'private' ? 'Private' : 'Draft'}</span>
}

export function EventList() {
  const record = useRecord<Overview>('/overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('display')
  const [reordering, setReordering] = useState(false)
  const [visible, setVisible] = useState(24)
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const events = record.data?.events ?? []
  const ordered = events.filter(event => (filter === 'all' || event.status === filter) &&
    (event.name + ' ' + event.description).toLowerCase().includes(query.trim().toLowerCase()))
  if (sort === 'name') ordered.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'date') ordered.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name))
  if (sort === 'photos') ordered.sort((a, b) => b.count - a.count)

  async function change(path: string, options: RequestInit, message: string) {
    setWorking(true); setError(''); setNotice('')
    try {
      await api(path, options)
      const result = await api<Overview>('/overview')
      record.setData(result)
      setNotice(message)
    } catch (error) { setError(reason(error)) }
    finally { setWorking(false) }
  }

  function shift(event: EventSummary, direction: number) {
    const index = events.indexOf(event)
    if (index < 0 || index + direction < 0 || index + direction >= events.length) return
    const slugs = moveItem(events, index, index + direction).map(item => item.slug)
    void change('/events', payload('PATCH', { slugs }), 'Portfolio order saved.')
  }

  return <>
    <Heading title="Events & Collections" description="Create and manage public, draft, and private galleries.">
      <div className="cms-row">
        <button className="cms-button" type="button" aria-expanded={reordering} aria-controls="portfolio-order" disabled={working || events.length < 2}
          onClick={() => { setReordering(value => !value); setNotice(''); setError('') }}><ListOrdered size={17} /> {reordering ? 'Done reordering' : 'Reorder galleries'}</button>
        <CreateLink />
      </div>
    </Heading>
    {!reordering && <div className="cms-filters">
      <label className="cms-search"><Search size={18} /><input aria-label="Search events" placeholder="Search events" value={query} onChange={event => { setQuery(event.target.value); setVisible(24) }} /></label>
      <label><span>Status</span><select aria-label="Status" value={filter} onChange={event => { setFilter(event.target.value); setVisible(24) }}><option value="all">All events</option><option value="published">Published</option><option value="draft">Drafts</option><option value="private">Private</option></select></label>
      <label><span>Sort by</span><select aria-label="Sort by" value={sort} onChange={event => { setSort(event.target.value); setVisible(24) }}><option value="display">Portfolio order</option><option value="name">Name</option><option value="date">Event date</option><option value="photos">Photo count</option></select></label>
    </div>}
    <Feedback error={error} notice={notice} />
    <section id="portfolio-order" className="cms-box" aria-label="Portfolio order" hidden={!reordering}>
      {reordering && <>
        <p className="cms-order-help">Published galleries appear in this order on the portfolio. The first published galleries are also featured on the homepage. Each move is saved automatically.</p>
        <ol className="cms-order-list">{events.map((event, index) => <li key={event.slug}>
          <strong>{event.name}</strong><Status status={event.status} />
          <div className="cms-row">
            <button className="cms-button" type="button" aria-label={`Move ${event.name} up`} disabled={working || index === 0} onClick={() => shift(event, -1)}><ArrowUp size={15} /> Up</button>
            <button className="cms-button" type="button" aria-label={`Move ${event.name} down`} disabled={working || index === events.length - 1} onClick={() => shift(event, 1)}><ArrowDown size={15} /> Down</button>
          </div>
        </li>)}</ol>
      </>}
    </section>
    {!reordering && <>
    {!record.data && <Loading error={record.error} retry={record.reload} />}
    {record.data && !ordered.length && <div className="cms-box cms-empty">No events match your search.</div>}
    <div className="cms-event-grid">{ordered.slice(0, visible).map(event => <article className="cms-event-card" key={event.slug}>
      <Link className="cms-event-image" to={eventPath(event.slug)} aria-label={`Edit ${event.name}`}>
        {event.cover ? <ResponsivePhoto photo={event.cover} variant="thumbnail" sizes="(max-width: 660px) 92vw, (max-width: 1050px) 43vw, 30vw" /> : <span>No cover yet</span>}
      </Link>
      <div className="cms-event-content">
        <div className="cms-event-meta"><h2>{event.name}</h2><details className="cms-more">
          <summary className="cms-icon" aria-label={`More actions for ${event.name}`}><MoreHorizontal size={19} /></summary>
          <div>
            {event.status !== 'private' && <button type="button" disabled={working} onClick={() => void change('/events/' + event.slug, payload('PATCH',
              { status: event.status === 'published' ? 'draft' : 'published' }), event.status === 'published' ? 'Event unpublished.' : 'Event published.')}>
              {event.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>}
            <button type="button" disabled={working} className="cms-delete" onClick={() => {
              if (window.confirm(`Permanently delete “${event.name}” and remove its gallery photographs? This cannot be undone.`)) {
                void change('/events/' + event.slug, { method: 'DELETE' }, 'Event deleted.')
              }
            }}>Delete event</button>
          </div>
        </details></div>
        <div className="cms-event-meta"><span>{event.count} {event.count === 1 ? 'photo' : 'photos'}</span><Status status={event.status} /></div>
        <div className="cms-event-links">
          <Link className="cms-button" to={eventPath(event.slug)}>Edit</Link>
          <Link className="cms-button primary" to={eventPath(event.slug) + '#upload'}><Plus size={15} /> Add Photos</Link>
          <Link className="cms-icon" aria-label={`Preview ${event.name}`} title="Preview" to={eventPath(event.slug) + '/preview'}><Eye size={18} /></Link>
        </div>
      </div>
    </article>)}</div>
    {ordered.length > visible && <button className="cms-button" type="button" onClick={() => setVisible(count => count + 24)}>Show more events</button>}
    </>}
  </>
}

function EventFields({ event, disabled, onChange }: {
  event: EventDetails; disabled: boolean; onChange: (event: EventDetails) => void
}) {
  return <div className="cms-fields">
    <label>Event name<input disabled={disabled} name="name" value={event.name} maxLength={100} required onChange={e => onChange({ ...event, name: e.target.value })} /></label>
    <label>Description <small>(optional)</small><textarea disabled={disabled} rows={4} value={event.description} maxLength={2000} onChange={e => onChange({ ...event, description: e.target.value })} /></label>
    <label>Event date <small>(optional)</small><input disabled={disabled} type="date" value={event.date} onChange={e => onChange({ ...event, date: e.target.value })} /></label>
    <label>Status<select aria-label="Status" disabled={disabled} value={event.status} onChange={e => onChange({ ...event, status: e.target.value as StudioEvent['status'] })}>
      <option value="draft">Draft</option><option value="published">Published</option><option value="private">Private</option>
    </select></label>
  </div>
}

export function CreateEvent() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [fields, setDetails] = useState<EventDetails>(() => params.get('visibility') === 'private' ? { ...defaultDetails, status: 'private' } : defaultDetails)
  const [slug, setSlug] = useState('')
  const [cover, setCover] = useState<File>()
  const [gallery, setGallery] = useState<File[]>([])
  const [progress, setProgress] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState<string[]>([])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setFailed([]); setWorking(true)
    try {
      let current = slug
      if (!current) {
        const result = await api<{ event: StudioEvent }>('/events', payload('POST', fields))
        current = result.event.slug
        setSlug(current)
      }
      const jobs = [...(cover ? [{ file: cover, cover: true }] : []), ...gallery.map(file => ({ file, cover: false }))]
      const remaining = new Set(jobs)
      let next = 0
      let completed = 0
      setProgress(jobs.length ? `Uploading 0 of ${jobs.length} photos` : 'Saving event…')
      const errors: string[] = []
      async function worker() {
        while (next < jobs.length) {
          const item = jobs[next++]!
          try {
            await uploadPhoto(item.cover ? coverId(current) : galleryId(current), item.file)
            remaining.delete(item)
          } catch (error) { errors.push(`${item.file.name} · ${reason(error)}`) }
          setProgress(`Processed ${++completed} of ${jobs.length} photos`)
        }
      }
      await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, worker))
      setCover([...remaining].find(item => item.cover)?.file)
      setGallery([...remaining].filter(item => !item.cover).map(item => item.file))
      if (errors.length) {
        setFailed(errors)
        setError('Your event was saved as a draft. Retry the failed uploads, or open the draft to continue later.')
        return
      }
      await api('/events/' + current, payload('PATCH', fields))
      navigate(eventPath(current))
    } catch (error) { setError(reason(error)) }
    finally { setWorking(false); setProgress('') }
  }

  return <>
    <Link className="cms-back" to="/admin/events"><ArrowLeft size={16} /> Event Galleries</Link>
    <Heading title="Create New Event" description="Create a collection and choose when it appears in the portfolio." />
    <form className="cms-box cms-event-form" onSubmit={submit}>
      <EventFields event={fields} disabled={working} onChange={setDetails} />
      <label>Cover photograph<input disabled={working} type="file" accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={event => setCover(event.target.files?.[0])} /></label>
      {cover && <small>Selected cover: {cover.name}</small>}
      <label>Gallery photographs<input disabled={working} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={event => setGallery(Array.from(event.target.files ?? []))} /></label>
      {!!gallery.length && <small>{gallery.length} gallery photos selected</small>}
      <Feedback error={error} notice={progress} />
      {failed.length > 0 && <ul className="cms-error">{failed.map((item, i) => <li key={i}>{item}</li>)}</ul>}
      <div className="cms-row">
        <button className="cms-button primary" type="submit" disabled={working}>{working ? 'Saving…' : failed.length ? 'Retry failed uploads' : fields.status === 'published' ? 'Create and publish' : fields.status === 'private' ? 'Create private gallery' : 'Save draft'}</button>
        {slug && <Link className="cms-button" to={eventPath(slug)}>Open draft</Link>}
      </div>
    </form>
  </>
}

type EventDetail = { event: StudioEvent; cover?: PhotoEntry; gallery: PhotoEntry[] }

export function EventEditor() {
  const { slug = '' } = useParams()
  return <EventEditorPage key={slug} slug={slug} />
}

function EventEditorPage({ slug }: { slug: string }) {
  const record = useRecord<EventDetail>('/events/' + slug)
  const [fields, setFields] = useState<EventDetails>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const event = record.data?.event
  const details: EventDetails | undefined = event && { name: event.name, description: event.description, date: event.date, status: event.status }
  const cover = record.data?.cover ?? record.data?.gallery[0]
  function refresh() { api<EventDetail>('/events/' + slug).then(record.setData).catch(error => setError(reason(error))) }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (event?.status === 'private' && fields?.status === 'published' && !window.confirm('Make this private gallery and its photographs public?')) return
    setBusy(true); setError(''); setNotice('')
    try {
      await api('/events/' + slug, payload('PATCH', fields ?? details))
      refresh()
      setNotice('Event details saved.')
    } catch (error) { setError(reason(error)) }
    finally { setBusy(false) }
  }

  if (!event || !details) return <Loading error={record.error} retry={record.reload} />
  return <>
    <Link className="cms-back" to="/admin/events"><ArrowLeft size={16} /> Event Galleries</Link>
    <Heading title={event.name} description={event.status === 'private' ? 'Private client gallery' : `/portfolio/${event.slug}`}>
      <div className="cms-row">
        {event.status === 'private' && <Link className="cms-button" to={`/admin/private?gallery=${encodeURIComponent(slug)}`}>Manage client access</Link>}
        <Link className="cms-button" to={eventPath(slug) + '/preview'}><Eye size={17} /> Preview Gallery</Link>
        <Link className="cms-button primary" to="#upload"><Upload size={17} /> Add Photos</Link>
      </div>
    </Heading>
    <div className="cms-event-editor">
      <div>
        <form className="cms-box cms-event-form" onSubmit={save}>
          <div className="cms-event-meta"><h2>Event details</h2><Status status={event.status} /></div>
          {cover && <div className="cms-event-image cms-cover-image"><ResponsivePhoto photo={cover} sizes="340px" /></div>}
          <EventFields event={fields ?? details} onChange={setFields} disabled={busy} />
          <Feedback error={error} notice={notice} />
          <button className="cms-button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </form>
        <details className="cms-box cms-cover-tools"><summary>Manage cover photo</summary>
          <PhotoBoard key={((record.data?.cover?.src ?? 'cover') + '-cover')} section={coverId(slug)} single onChange={refresh} />
        </details>
      </div>
      <section className="cms-box"><div className="cms-event-meta"><h2>Gallery photographs</h2><Upload size={19} /></div>
        <PhotoBoard section={galleryId(slug)} setCover onChange={refresh} />
      </section>
    </div>
  </>
}

export function EventPreview() {
  const { slug = '' } = useParams()
  const { data, error, reload } = useRecord<EventDetail>('/events/' + slug)
  if (!data) return <Loading error={error} retry={reload} />
  const cover = data.cover ?? data.gallery[0]
  return <>
    <Link className="cms-back" to={eventPath(slug)}><ArrowLeft size={16} /> Back to event</Link>
    <Heading title={data.event.name} description={data.event.description || 'Gallery preview'}>
      <div className="cms-row"><Status status={data.event.status} />
        {data.event.status === 'published' && <Link className="cms-button" to={`/portfolio/${slug}`} target="_blank" rel="noreferrer">Open public gallery</Link>}
      </div>
    </Heading>
    {cover && <div className="cms-preview-cover"><ResponsivePhoto photo={cover} sizes="95vw" /></div>}
    {data.gallery.length ? <MasonryGallery photos={data.gallery} /> : <p className="cms-box">This gallery has no photographs yet.</p>}
  </>
}




