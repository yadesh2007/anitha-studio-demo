import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Overview, StudioFilm } from '../config/cms'
import { Feedback, Heading, Loading } from './AdminLayout'
import { api, moveItem, payload, reason, useRecord } from './api'

type FilmRecord = { films: StudioFilm[]; revision: string }

export function ManageFilms() {
  const record = useRecord<FilmRecord>('/films')
  const [draft, setDraft] = useState<StudioFilm[]>()
  const [editing, setEditing] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState(false)
  if (!record.data) return <Loading error={record.error} retry={record.reload} />
  const data = record.data
  const films = draft ?? data.films
  const current = films.find(film => film.id === editing)

  function set(film: StudioFilm) {
    setDraft(films.map(item => item.id === film.id ? film : item))
    setNotice('')
  }

  async function save() {
    setSaving(true); setError(''); setNotice('')
    try {
      record.setData(await api<FilmRecord>('/films', payload('PUT', { films, revision: data.revision })))
      setDraft(undefined); setNotice('Films and reels saved.')
    } catch (failure) { setError(reason(failure)) }
    finally { setSaving(false) }
  }

  return <>
    <Heading title="Films and Reels" description="Add studio-approved footage using direct HTTPS MP4 or WebM links.">
      <button type="button" className="cms-button" disabled={saving || films.length >= 60} onClick={() => {
        const id = crypto.randomUUID()
        setDraft([...films, { id, title: '', url: '', poster: '', kind: 'film', category: '', published: false }])
        setEditing(id); setPreview(false)
      }}>Add film or reel</button>
    </Heading>
    <Feedback error={error} notice={notice} />
    <div className="cms-event-editor">
      <section className="cms-box cms-fields" aria-label="Film order">
        {!films.length && <p>No films or reels have been added.</p>}
        {films.map((film, index) => <div key={film.id} className="cms-media-row">
          <button className="cms-link" type="button" onClick={() => { setEditing(film.id); setPreview(false) }}>{film.title || 'Untitled film'} · {film.published ? 'Published' : 'Draft'}</button>
          <div className="cms-row"><button type="button" className="cms-button small" disabled={saving || !index} aria-label={`Move ${film.title || 'film'} earlier`} onClick={() => setDraft(moveItem(films, index, index - 1))}>Earlier</button>
            <button type="button" className="cms-button small" disabled={saving || index === films.length - 1} aria-label={`Move ${film.title || 'film'} later`} onClick={() => setDraft(moveItem(films, index, index + 1))}>Later</button></div>
        </div>)}
        {draft && <div className="cms-row"><button type="button" className="cms-button primary" disabled={saving} onClick={() => void save()}>Save film changes</button>
          <button type="button" className="cms-button" disabled={saving} onClick={() => { setDraft(undefined); setEditing(''); setError(''); record.reload() }}>Discard edits</button></div>}
      </section>
      {current && <section key={current.id} className="cms-box cms-fields">
        <label>Title<input maxLength={100} value={current.title} onChange={event => set({ ...current, title: event.target.value })} /></label>
        <label>Video URL<input type="url" maxLength={1200} value={current.url} onChange={event => { setPreview(false); set({ ...current, url: event.target.value }) }} /></label>
        <label>Poster URL (optional)<input type="url" maxLength={1200} value={current.poster} onChange={event => set({ ...current, poster: event.target.value })} /></label>
        <label>Category (optional)<input maxLength={60} value={current.category} onChange={event => set({ ...current, category: event.target.value })} /></label>
        <label>Format<select value={current.kind} onChange={event => set({ ...current, kind: event.target.value === 'reel' ? 'reel' : 'film' })}><option value="film">Film</option><option value="reel">Vertical reel</option></select></label>
        <label className="cms-check"><input type="checkbox" checked={current.published} onChange={event => set({ ...current, published: event.target.checked })} /> Publish on the website</label>
        <div className="cms-row"><button type="button" className="cms-button" disabled={!/^https:\/\//i.test(current.url)} onClick={() => setPreview(value => !value)}>{preview ? 'Close preview' : 'Preview film'}</button>
          <button type="button" className="cms-button danger" disabled={saving} onClick={() => {
            if (window.confirm('Remove this film from the website when changes are saved?')) { setDraft(films.filter(film => film.id !== current.id)); setEditing(''); setPreview(false) }
          }}>Remove film</button></div>
        {preview && <video className="cms-film-preview" src={current.url} controls playsInline preload="metadata" />}
      </section>}
    </div>
  </>
}

export function PrivateGalleries() {
  const record = useRecord<Overview>('/overview')
  const [params, setParams] = useSearchParams()
  if (!record.data) return <Loading error={record.error} retry={record.reload} />
  const events = record.data.events.filter(event => event.status === 'private')
  const slug = events.find(event => event.slug === params.get('gallery'))?.slug ?? ''
  return <><Heading title="Private Galleries" description="Share an expiring link with a client or revoke an existing link.">
    <Link className="cms-button primary" to="/admin/events/new?visibility=private">Create private gallery</Link>
  </Heading>
    <div className="cms-event-editor"><section className="cms-box cms-fields">
      {events.length ? <label>Private gallery<select aria-label="Private gallery" value={slug} onChange={event => setParams(event.target.value ? { gallery: event.target.value } : {}, { replace: true })}><option value="">Select a gallery</option>
        {events.map(event => <option key={event.slug} value={event.slug}>{event.name}</option>)}</select></label> : <p>Choose Private as the status for an event to share it here.</p>}
      <Link to={slug ? `/admin/events/${slug}` : '/admin/events'} className="cms-link">{slug ? 'Edit selected gallery' : 'Open event galleries'}</Link>
    </section>{slug && <ManageGrant key={slug} slug={slug} />}</div>
  </>
}

function ManageGrant({ slug }: { slug: string }) {
  const path = `/grants/${slug}`
  const record = useRecord<{ expires: number | null }>(path)
  const [link, setLink] = useState('')
  const [hours, setHours] = useState(72)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const active = Boolean(record.data?.expires && record.data.expires > Date.now())

  async function change(method: 'POST' | 'DELETE') {
    if (active && !window.confirm(method === 'DELETE' ? 'Revoke the current link?' : 'Replace the current link? The old link will stop working.')) return
    setSaving(true); setError(''); setNotice('')
    try {
      const grant = await api<{ expires: number | null; link?: string }>(path, payload(method, { hours }))
      record.setData(grant)
      setLink(grant.link ? new URL(grant.link, location.origin).href : '')
      setNotice(grant.link ? 'Link created. Copy it before leaving this page.' : 'Link revoked.')
    } catch (failure) { setError(reason(failure)) }
    finally { setSaving(false) }
  }

  return <section className="cms-box cms-fields">
    <h2>Client access</h2>
    {!record.data ? <Loading error={record.error} retry={record.reload} /> : <>
      <p>{active ? `Active until ${new Date(record.data.expires!).toLocaleString()}` : 'No active link.'}</p>
      <form className="cms-fields" onSubmit={event => { event.preventDefault(); void change('POST') }}>
        <label>Expires in hours<input type="number" min={1} max={720} value={hours} onChange={event => setHours(Number(event.target.value))} required /></label>
        <div className="cms-row"><button type="submit" className="cms-button primary" disabled={saving}>{active ? 'Replace link' : 'Create link'}</button>
          {active && <button type="button" className="cms-button danger" disabled={saving} onClick={() => void change('DELETE')}>Revoke</button>}</div>
      </form>
      {link && <>
        <label>Share this link<input readOnly value={link} onFocus={event => event.target.select()} /></label>
        <button className="cms-button" type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(link)
            setError(''); setNotice('Link copied.')
          } catch {
            setError('Select and copy the link from the field above.')
          }
        }}>Copy link</button>
      </>}
    </>}
    <Feedback notice={notice} error={error} />
  </section>
}
