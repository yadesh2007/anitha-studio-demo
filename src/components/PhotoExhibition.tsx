import { useEffect, useRef, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { EventSummary } from '../config/cms'
import type { PhotoEntry } from '../config/photoCatalog'
import { ResponsivePhoto } from './ResponsivePhoto'

type Room = EventSummary & { cover: PhotoEntry }
const spatialMedia = '(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export function PhotoExhibition({ events }: { events: EventSummary[] }) {
  const rooms = events.filter((event): event is Room => event.status === 'published' && Boolean(event.cover))
  const runway = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const count = rooms.length

  useEffect(() => {
    const track = runway.current
    const viewport = stage.current
    if (!track || !viewport || count < 2) return
    const camera = viewport.querySelector<HTMLElement>('.exhibition-camera')
    const frames = [...viewport.querySelectorAll<HTMLAnchorElement>('.exhibition-frame')]
    if (!camera) return
    const media = window.matchMedia(spatialMedia)
    let animation = 0
    let tiltX = 0
    let tiltY = 0

    function draw() {
      animation = 0
      if (!track || !viewport || !camera || !media.matches) return
      const rect = track.getBoundingClientRect()
      const height = rect.height - viewport.offsetHeight
      const pin = parseFloat(getComputedStyle(viewport).top) || 0
      const progress = height > 0 ? clamp((pin - rect.top) / height, 0, 1) * (count - 1) : 0
      const span = Math.min(rect.width * .31, 430)
      const nearest = Math.round(progress)
      camera.style.transform = `rotateX(${tiltY}deg) rotateY(${tiltX}deg)`

      frames.forEach((frame, index) => {
        const distance = index - progress
        const side = index % 2 === 0 ? 1 : -1
        const lateral = clamp(Math.abs(distance), 0, 1.4)
        const depth = -distance * 390
        const x = span * lateral * side * (distance < 0 ? 2.15 : 1.06)
        const y = Math.sin(distance * .95) * 73
        const opacity = distance < 0 ? clamp(1.65 + distance * 1.65, 0, 1) : 1
        const exposure = clamp(1 - Math.abs(distance) * .32, .4, 1)
        frame.style.transform = `translate3d(${x}px,${y}px,${depth}px) rotateY(${side * lateral * -15}deg) rotateZ(${side * lateral * 3}deg)`
        frame.style.opacity = String(opacity)
        frame.style.setProperty('--room-exposure', String(exposure))
        frame.style.visibility = opacity > .06 && distance < 2.5 ? 'visible' : 'hidden'
        frame.tabIndex = index === nearest ? 0 : -1
        frame.dataset.current = String(index === nearest)
      })
    }

    function schedule() {
      if (media.matches && !animation) animation = requestAnimationFrame(draw)
    }
    function point(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !viewport || !media.matches) return
      const bounds = viewport.getBoundingClientRect()
      tiltX = (event.clientX - bounds.left - bounds.width / 2) / bounds.width * 4
      tiltY = (bounds.top + bounds.height / 2 - event.clientY) / bounds.height * 3
      schedule()
    }
    function resetTilt() {
      tiltX = 0
      tiltY = 0
      schedule()
    }
    function sync() {
      if (media.matches) {
        schedule()
        return
      }
      camera?.removeAttribute('style')
      frames.forEach(frame => {
        frame.removeAttribute('style')
        frame.removeAttribute('tabindex')
        delete frame.dataset.current
      })
    }

    media.addEventListener('change', sync)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    viewport.addEventListener('pointermove', point)
    viewport.addEventListener('pointerleave', resetTilt)
    sync()
    return () => {
      cancelAnimationFrame(animation)
      media.removeEventListener('change', sync)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      viewport.removeEventListener('pointermove', point)
      viewport.removeEventListener('pointerleave', resetTilt)
    }
  }, [count])

  if (!count) return null
  return <>
    <section className="photo-exhibition" aria-labelledby="exhibition-title">
      <div className="exhibition-intro press-frame">
        <h2 id="exhibition-title" className="press-heading"><span>The viewing</span><span><em>rooms.</em></span></h2>
        <Link className="press-link" to="/portfolio">Explore every collection <ArrowUpRight size={17} /></Link>
      </div>
      <div className="exhibition-runway" data-spatial={count > 1} ref={runway} style={{ '--room-count': count } as CSSProperties}>
        <div className="exhibition-stage" ref={stage}>
          <div className="exhibition-camera">
            {rooms.map(({ slug, name, cover }) => <Link className="exhibition-frame" key={slug} to={`/portfolio/${slug}`} aria-label={`View ${name}`} data-portrait={cover.height > cover.width}>
              <ResponsivePhoto key={cover.src} photo={cover} sizes="(max-width: 699px) 78vw, 68vw" />
              <span className="exhibition-label"><span>{name}</span><ArrowUpRight size={22} aria-hidden="true" /></span>
            </Link>)}
          </div>
        </div>
      </div>
    </section>
    {count > 1 && <section className="exhibition-index press-frame" aria-label="Viewing room index">
      <ul>
        {rooms.map(({ slug, name, cover }) => <li key={slug}>
          <Link to={`/portfolio/${slug}`}>
            <ResponsivePhoto key={cover.src} photo={cover} variant="thumbnail" sizes="250px" />
            <span>{name}<ArrowUpRight size={15} aria-hidden="true" /></span>
          </Link>
        </li>)}
      </ul>
    </section>}
  </>
}
