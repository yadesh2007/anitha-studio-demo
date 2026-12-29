import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Download, Film, Play, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MasonryGallery } from '../components/Galleries'
import type { StudioFilm } from '../config/cms'
import type { PhotoEntry } from '../config/photoCatalog'
import { usePublicCatalog } from '../photos/PhotoCatalog'

export function Films() {
  const { settings, loading } = usePublicCatalog()
  const [category, setCategory] = useState('')
  const [playing, setPlaying] = useState<StudioFilm>()
  const player = useRef<HTMLDialogElement>(null)
  const [failed, setFailed] = useState(false)
  const available = settings.films ?? []
  const categories = [...new Set(available.map(film => film.category).filter(Boolean))]
  const visible = category ? available.filter(film => film.category === category) : available
  const films = visible.filter(film => film.kind === 'film')
  const reels = visible.filter(film => film.kind === 'reel')

  function open(film: StudioFilm) {
    setFailed(false)
    setPlaying(film)
    player.current?.showModal()
  }

  function tile(film: StudioFilm) {
    return <button className="film-tile" key={film.id} onClick={() => open(film)} type="button">
      <span className="film-poster">{film.poster ? <img src={film.poster} alt="" loading="lazy" /> : <Film size={32} aria-hidden="true" />}
        <span className="press-film-play"><Play size={17} fill="currentColor" aria-hidden="true" /></span></span>
      <span className="film-title">{film.title}<ArrowUpRight size={18} aria-hidden="true" /></span>
    </button>
  }

  if (loading) return <p className="frame interior" role="status">Loading films…</p>
  if (!available.length) return <section className="frame interior"><h1>Films</h1><p>Explore the photography collections.</p><Link to="/portfolio" className="text-link">View portfolio <ArrowUpRight size={16} /></Link></section>

  return <section className="frame interior film-page">
    <div className="page-heading"><h1>Films &amp; reels</h1><p>Celebrations in motion.</p></div>
    {!!categories.length && <label className="film-filter">Category <select value={category} onChange={event => setCategory(event.target.value)}><option value="">All stories</option>
      {categories.map(item => <option key={item}>{item}</option>)}</select></label>}
    {films[0] && <div className="featured-film">{tile(films[0])}</div>}
    {films.length > 1 && <section className="film-archive"><h2>Film archive</h2><div className="film-grid">{films.slice(1).map(tile)}</div></section>}
    {!!reels.length && <section className="film-archive"><h2>Reels</h2><div className="reel-strip">{reels.map(tile)}</div></section>}
    <dialog className="film-player" ref={player} aria-label={playing?.title ?? 'Film player'} onClose={() => setPlaying(undefined)}>
      <button type="button" aria-label="Close film" autoFocus className="icon-button" onClick={() => player.current?.close()}><X size={22} /></button>
      {playing && <video key={playing.id} src={playing.url} poster={playing.poster || undefined} controls playsInline preload="metadata" onError={() => setFailed(true)} />}
      {failed && <p role="alert">This film could not be loaded.</p>}
    </dialog>
  </section>
}

type ClientGallery = { event: { name: string }; gallery: PhotoEntry[] }

export function ClientGallery() {
  const [initial] = useState(() => location.hash.slice(1))
  const [access, setAccess] = useState(initial)
  const [attempt, setAttempt] = useState({ value: initial, number: 0 })
  const [result, setResult] = useState<ClientGallery>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    if (import.meta.env.VITE_STATIC_DEMO === 'true') return
    const controller = new AbortController()
    async function load() {
      const path = '/api/photos/client'
      if (attempt.value) {
        const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access: attempt.value }), signal: controller.signal })
        if (!response.ok) throw new Error()
      }
      const response = await fetch(path, { signal: controller.signal })
      if (!response.ok) throw new Error()
      const data = await response.json() as ClientGallery
      if (controller.signal.aborted) return
      history.replaceState(history.state, '', location.pathname + location.search)
      setResult(data)
      setAccess('')
    }
    load().catch(() => { if (!controller.signal.aborted) setFailed(Boolean(attempt.value)) })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [attempt])

  if (import.meta.env.VITE_STATIC_DEMO === 'true') return <section className="frame interior"><h1>Client gallery</h1><p>Open the link shared by the studio to access your private gallery.</p></section>
  return <section className="frame interior client-page">
    <div className="page-heading"><h1>{result?.event.name ?? 'Client gallery'}</h1></div>
    {busy && <p role="status">Checking gallery access…</p>}
    {!busy && !result && <form className="client-form" onSubmit={event => {
      event.preventDefault(); setFailed(false); setBusy(true)
      const entered = access.trim()
      setAttempt(previous => ({ value: entered.includes('#') ? entered.split('#').at(-1) ?? '' : entered, number: previous.number + 1 }))
    }}>
      <label>Gallery link or access code<input value={access} required maxLength={400} autoComplete="off" onChange={event => setAccess(event.target.value)} /></label>
      {failed && <p role="alert">This link is invalid, expired, or revoked. Contact the studio for a new link.</p>}
      <button type="submit" className="button button-dark">Open gallery</button>
    </form>}
    {result && (result.gallery.length ? <>
      <MasonryGallery photos={result.gallery} />
      <details className="download-list"><summary>Download photographs</summary>
        <ul>{result.gallery.map((photo, index) => <li key={photo.id}><a className="text-link" href={`${photo.src}?download=1`}><Download size={16} /> {photo.alt || `Photograph ${index + 1}`}</a></li>)}</ul>
      </details>
    </> : <p>Photographs will appear here when the studio adds them.</p>)}
  </section>
}
