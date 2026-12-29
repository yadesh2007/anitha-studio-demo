import { useRef, useState } from 'react'
import { ArrowUpRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { PhotoMatch } from '../config/cms'
import { searchSamplePhotographs } from '../photos/PhotoCatalog'
import { ResponsivePhoto } from './ResponsivePhoto'

export function PhotoSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PhotoMatch[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const request = useRef(0)

  async function search() {
    const words = query.trim()
    if (!words) return
    const current = ++request.current
    setError(false)
    setBusy(true)
    setResults(undefined)
    try {
      if (import.meta.env.VITE_STATIC_DEMO === 'true') {
        setResults(searchSamplePhotographs(words))
      } else {
        const response = await fetch(`/api/photos/search?q=${encodeURIComponent(words)}`, { signal: AbortSignal.timeout(8000) })
        if (!response.ok) throw new Error()
        const data = await response.json() as { matches: PhotoMatch[] }
        if (current === request.current) setResults(data.matches)
      }
    } catch {
      if (current === request.current) setError(true)
    } finally {
      if (current === request.current) setBusy(false)
    }
  }

  return <div className="photo-search">
    <form onSubmit={event => { event.preventDefault(); void search() }}>
      <label htmlFor="photo-keywords">Find photographs</label>
      <div><input id="photo-keywords" type="search" required placeholder="Try sunset, bridal, or birthday" maxLength={160} value={query} onChange={event => {
        request.current++; setQuery(event.target.value); setBusy(false); setResults(undefined); setError(false)
      }} /><button type="submit" className="button button-dark" disabled={busy}><Search size={17} aria-hidden="true" /> Search</button></div>
    </form>
    {busy && <p role="status">Finding photographs…</p>}
    {error && <p role="alert">Photograph search is unavailable. Try again or browse the collections below.</p>}
    {results && <p role="status">{results.length ? `${results.length} ${results.length === 1 ? 'photograph' : 'photographs'} found` : 'No matches. Try a shorter search.'}</p>}
    {!!results?.length && <div className="photo-search-grid">{results.map(({ photo, event, slug }) => <Link key={`${slug}/${photo.id}`} to={`/portfolio/${slug}`}>
      <ResponsivePhoto photo={photo} sizes="(max-width: 640px) 44vw, 22vw" />
      <span>{event}<ArrowUpRight size={15} aria-hidden="true" /></span>
    </Link>)}</div>}
  </div>
}
