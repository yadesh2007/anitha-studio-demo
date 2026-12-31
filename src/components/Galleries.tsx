import { lazy, Suspense, useState } from 'react'
import { ArrowUpRight, Maximize2 } from 'lucide-react'
import { m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { Photo } from '../config/galleries'
import { ResponsivePhoto } from './ResponsivePhoto'
const PhotoLightbox = lazy(() => import('./PhotoLightbox'))

type DisplayOccasion = { slug: string; name: string; cover?: Photo }

export function OccasionCard({ occasion, sizes = '(max-width: 559px) 47vw, (max-width: 929px) 45vw, 25vw' }: { occasion: DisplayOccasion; sizes?: string }) {
  return <Link to={`/portfolio/${occasion.slug}`} className="occasion-card">
    {occasion.cover && <div className="occasion-media">
      <ResponsivePhoto photo={occasion.cover} className="occasion-photo" sizes={sizes} />
    </div>}
    <div className="occasion-caption"><h3>{occasion.name}</h3><ArrowUpRight size={18} aria-hidden="true" /></div>
  </Link>
}

export function PortfolioGrid({ occasions, editorial = false, sizes = '(max-width: 700px) 90vw, 68vw' }: {
  occasions: DisplayOccasion[]; editorial?: boolean; sizes?: string
}) {
  if (!editorial) return <div className="portfolio-grid">{occasions.map(occasion => <OccasionCard key={occasion.slug} occasion={occasion} />)}</div>

  const illustrated = occasions.filter(occasion => occasion.cover)
  const withoutCovers = occasions.filter(occasion => !occasion.cover)
  return <div className="press-collections">
    <div className="press-collection-grid">{illustrated.map(occasion =>
      <OccasionCard key={occasion.slug} occasion={occasion} sizes={sizes} />)}</div>
    {!!withoutCovers.length && <ul className="editorial-collection-links">{withoutCovers.map(occasion => <li key={occasion.slug}>
      <Link to={`/portfolio/${occasion.slug}`}>{occasion.name}<ArrowUpRight size={18} aria-hidden="true" /></Link>
    </li>)}</ul>}
  </div>
}

export function MasonryGallery({ photos, strip = false, story = false }: { photos: Photo[]; strip?: boolean; story?: boolean }) {
  const [current, setCurrent] = useState<number | null>(null)
  const [visible, setVisible] = useState(24)
  const reduced = useReducedMotion()
  return <>
    <div className={strip ? 'photo-strip press-frame' : story ? 'press-photo-sequence' : 'masonry'}
      tabIndex={strip && photos.length > 1 ? 0 : undefined} aria-label={strip ? 'Browse selected photographs' : undefined} role={strip ? 'group' : undefined}>
      {photos.slice(0, visible).map((photo, i) => <m.button key={`${photo.src}-${i}`} type="button" className="gallery-item"
        aria-label={`View photograph: ${photo.alt}`} data-portrait={photo.height > photo.width}
        initial={reduced || story || strip ? false : { opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '0px 0px 24px 0px' }} transition={{ duration: reduced ? 0 : .38 }}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setCurrent(i) }}>
        <ResponsivePhoto photo={photo} className={story ? 'reveal-print' : undefined} sizes={strip ? '(max-width: 760px) 76vw, 54vw' : story ? '(max-width: 650px) 93vw, 66vw' : '(max-width: 559px) 90vw, (max-width: 929px) 45vw, 32vw'} />
        <span className="gallery-expand"><Maximize2 size={16} aria-hidden="true" /></span>
      </m.button>)}
    </div>
    {photos.length > visible && <button className='button button-outline load-photos' type='button' onClick={() => setVisible(count => count + 24)}>Load more photos</button>}
    {current !== null && <Suspense fallback={<p className='sample-note' role='status'>Opening photograph…</p>}>
      <PhotoLightbox photos={photos} initial={current} onClose={() => setCurrent(null)} />
    </Suspense>}
  </>
}




