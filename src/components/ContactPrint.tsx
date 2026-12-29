import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { PhotoEntry } from '../config/photoCatalog'
import type { EventSummary } from '../config/cms'
import { ResponsivePhoto } from './ResponsivePhoto'

const samples = [
  { src: '/images/hero/placeholder-wedding.webp', name: 'Wedding', slug: 'wedding' },
  { src: '/images/hero/placeholder-pre-wedding.webp', name: 'Pre-wedding', slug: 'pre-wedding' },
  { src: '/images/hero/placeholder-reception.webp', name: 'Reception', slug: 'reception' },
]

export function ContactPrint({ heroPhotos, slideSeconds, events, locality }: {
  heroPhotos: PhotoEntry[]; slideSeconds: number; events: EventSummary[]; locality: string
}) {
  const surface = useRef<HTMLElement>(null)
  const fingers = useRef<{ x: number; y: number } | null>(null)
  const hover = useRef<number | undefined>(undefined)
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [foreground, setForeground] = useState(() => !document.hidden)
  const length = heroPhotos.length
  const start = Math.min(Math.max(0, index - 1), Math.max(0, length - 3))
  const panels = heroPhotos.slice(start, start + 3)
  const active = heroPhotos[index]

  function details(photo: PhotoEntry) {
    const sample = samples.find(item => item.src === photo.src)
    const event = events.find(item => item.slug === (photo.eventSlug || sample?.slug) && item.status === 'published')
    return { event, name: event?.name || sample?.name || photo.caption || photo.alt }
  }

  function step(direction: number) { setIndex(current => (current + direction + length) % length) }

  useEffect(() => {
    if (!surface.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: .15 })
    observer.observe(surface.current)
    const sync = () => setForeground(!document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync); window.clearTimeout(hover.current) }
  }, [])

  useEffect(() => {
    if (reduced || focused || !visible || !foreground || length < 2) return
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % length), slideSeconds * 1000)
    return () => window.clearTimeout(timer)
  }, [index, length, focused, visible, foreground, reduced, slideSeconds])

  const current = active ? details(active) : undefined
  return <section ref={surface} className="print-hero" aria-label="Featured photography"
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
    onKeyDown={event => {
      if (length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1)
    }}>
    <div className="print-masthead press-frame">
      <p className="print-locality">Photography · {locality}</p>
      <h1><span>Every Moment.</span><em>A Timeless Memory.</em></h1>
      <Link className="press-link" to="/portfolio">Explore collections <ArrowUpRight size={17} /></Link>
    </div>
    {length > 0 && <>
      <div className="print-panels" style={{ gridTemplateColumns: panels.map((_, offset) => start + offset === index ? 'minmax(0, 8fr)' : 'minmax(44px, 1fr)').join(' ') }}
        onTouchStart={event => { const t = event.touches[0]; if (t) fingers.current = { x: t.clientX, y: t.clientY } }}
        onTouchCancel={() => { fingers.current = null }}
        onTouchEnd={event => {
          const initial = fingers.current; const end = event.changedTouches[0]; fingers.current = null
          if (!initial || !end || length < 2) return
          const dx = end.clientX - initial.x; const dy = end.clientY - initial.y
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) step(dx < 0 ? 1 : -1)
        }}>
        {panels.map((photo, offset) => {
          const selected = start + offset === index
          const item = details(photo)
          return <div className="print-panel" data-active={selected} key={photo.id}>
            <button type="button" className="print-select" aria-label={`Feature ${item.name}`} aria-pressed={selected} onClick={() => setIndex(start + offset)}
              onPointerEnter={event => {
                if (!selected && !reduced && event.pointerType === 'mouse') hover.current = window.setTimeout(() => setIndex(start + offset), 180)
              }} onPointerLeave={() => window.clearTimeout(hover.current)}>
              <ResponsivePhoto photo={photo} priority={start + offset === 0} eager
                sizes={selected ? '(max-width: 760px) 1050px, 82vw' : '(max-width: 760px) 180px, 24vw'} />
            </button>
            {selected && <Link className="print-panel-link" to={item.event ? `/portfolio/${item.event.slug}` : '/portfolio'} aria-label={item.event ? `Open ${item.event.name}` : 'Open the portfolio'}><ArrowUpRight size={21} /></Link>}
          </div>
        })}
      </div>
      <div className="print-underlay press-frame">
        <div className="print-caption" aria-live={focused ? 'polite' : 'off'}>
          <AnimatePresence initial={false} mode="wait">
            <m.span key={active?.id} initial={reduced ? false : { y: 28, opacity: .45 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? undefined : { y: -20, opacity: 0 }} transition={{ duration: reduced ? 0 : .23 }}>{current?.name}</m.span>
          </AnimatePresence>
          {active?.caption && active.caption !== current?.name && <small>{active.caption}</small>}
        </div>
      </div>
    </>}
  </section>
}
