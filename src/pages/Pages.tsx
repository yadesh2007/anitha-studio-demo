import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { BookingForm } from '../components/BookingForm'
import { ContactLinks, StudioAddress } from '../components/Footer'
import { MasonryGallery, PortfolioGrid } from '../components/Galleries'
import { ContactPrint } from '../components/ContactPrint'
import { PhotoExhibition } from '../components/PhotoExhibition'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import { PhotoSearch } from '../components/PhotoSearch'
import { useEventPhotos, usePhotos, usePublicCatalog, useStudioProfile } from '../photos/PhotoCatalog'
import type { Photo } from '../config/galleries'

function BookingCallout({ photo, cinematic = false }: { photo?: Photo; cinematic?: boolean }) {
  return <section className={cinematic ? 'press-booking home-enquiry' : 'press-booking'}>
    {photo && <div className="home-enquiry-media" aria-hidden="true">
      <ResponsivePhoto key={photo.src} photo={photo} sizes="100vw" />
    </div>}
    <div className="press-frame">
      <h2>Tell us <em>your story.</em></h2>
      <Link to="/contact#booking" className={cinematic ? 'home-enquiry-link' : 'press-link'}>Make an enquiry <ArrowUpRight size={18} aria-hidden="true" /></Link>
    </div>
  </section>
}

export function Home() {
  const studio = useStudioProfile()
  const heroPhotos = usePhotos('home-hero')
  const highlights = usePhotos('home-highlights')
  const [space] = usePhotos('about-studio')
  const [team] = usePhotos('about-team')
  const { events, settings } = usePublicCatalog()
  const displayed = new Set(heroPhotos.map(photo => photo.src))
  const collections = events.filter(event => {
    if (event.status !== 'published' || !event.cover || displayed.has(event.cover.src)) return false
    displayed.add(event.cover.src)
    return true
  })
  const roomCount = Math.min(settings.featuredCount, Math.max(2, collections.length - 2))
  const rooms = collections.slice(0, roomCount)
  const stories = collections.slice(roomCount, roomCount + 4)
  const visibleSources = new Set([...heroPhotos.map(photo => photo.src), ...[...rooms, ...stories].map(event => event.cover?.src)])
  const featured = highlights.filter(photo => {
    if (visibleSources.has(photo.src)) return false
    visibleSources.add(photo.src)
    return true
  })
  const spareCover = collections[rooms.length + stories.length]?.cover
  const enquiry = featured.length > 2 ? featured[0] : spareCover ?? heroPhotos.at(-1) ?? featured[0]
  const selected = featured.filter(photo => photo.src !== enquiry?.src)
  return <>
    <ContactPrint key={JSON.stringify(heroPhotos.map(photo => photo.src))} heroPhotos={heroPhotos} slideSeconds={settings.slideSeconds} events={events} locality={studio.locality} />
    <PhotoExhibition events={rooms} />
    {!!stories.length && <section className="story-collections" aria-labelledby="occasion-stories-title">
      <div className="press-frame">
        <div className="press-section-head">
          <h2 id="occasion-stories-title" className="press-heading"><span>Occasion</span>{' '}<span><em>stories.</em></span></h2>
          <Link className="press-link" to="/portfolio">All collections <ArrowUpRight size={17} /></Link>
        </div>
        <PortfolioGrid occasions={stories} editorial sizes="(max-width: 760px) 58vw, 57vw" />
      </div>
    </section>}
    <section id="studio-introduction" className="approach-story press-frame">
      <div className="approach-text">
        <h2 className="press-heading"><span>Our approach</span><span><em>to photography.</em></span></h2>
        <p>{studio.introduction}</p>
        <Link className="press-link" to="/about">Meet the studio <ArrowUpRight size={17} /></Link>
      </div>
      {(team || space) && <figure className="approach-portrait reveal-print"><ResponsivePhoto photo={(team ?? space)!} sizes="(max-width: 700px) 88vw, 49vw" /></figure>}
      {team && space && <figure className="approach-detail reveal-print from-side"><ResponsivePhoto photo={space} sizes="(max-width: 700px) 52vw, 34vw" /></figure>}
    </section>
    {settings.showHighlights && selected.length > 0 && <section className="press-selected" aria-labelledby="selected-photographs-title">
        <div className="press-section-head press-frame"><h2 id="selected-photographs-title" className="press-heading"><span>Selected</span>{' '}<span><em>photographs.</em></span></h2>
          {selected.some(photo => photo.placeholder) && <p>Sample imagery for preview.</p>}
        </div>
        <MasonryGallery photos={selected} strip />
    </section>}
    {!!settings.films?.length && <section className="frame cinematic-film-promo"><div><h2>Celebrations in motion.</h2><p>Films and short stories from the studio.</p></div><Link className="text-link" to="/films">Watch films <ArrowRight size={17} /></Link></section>}
    <BookingCallout photo={enquiry} cinematic />
  </>
}

export function Portfolio() {
  const { events: occasions, loading, error } = usePublicCatalog()
  return <>
    <section className="press-frame interior press-portfolio">
      <div className="press-portfolio-head">
        <h1>Photography <em>collections</em></h1>
        <p>Choose an occasion to explore its gallery.</p>
        {occasions.some(({ cover }) => cover?.placeholder) &&
          <p className="sample-note">Sample imagery for preview. Services pending studio confirmation.</p>}
      </div>
      {loading && <p role='status'>Loading collections…</p>}
      {error && <p role='status'>Collections are temporarily unavailable.</p>}
      <PhotoSearch />
      <PortfolioGrid occasions={occasions} editorial />
    </section>
    <BookingCallout />
  </>
}

export function OccasionGallery() {
  const { slug } = useParams()
  const { events, loading, error } = usePublicCatalog()
  const result = useEventPhotos(slug)
  const occasion = events.find(item => item.slug === slug)
  if (error || result?.error) return <section className="frame interior" role="status">This gallery is temporarily unavailable.</section>
  if (result?.missing || (!loading && !occasion)) return <NotFound />
  if (!occasion || !result?.photos) return <section className="frame interior" role="status">Loading gallery…</section>
  const gallery = result.photos
  const others = events.filter(item => item.slug !== occasion.slug).slice(0, 3)
  return <>
    <section className="press-occasion press-frame" data-has-cover={Boolean(occasion.cover)}>
      <div className="press-occasion-heading">
        <Link className="press-link" to="/portfolio"><ArrowLeft size={16} /> Collections</Link>
        <h1>{occasion.name}</h1>
        {occasion.description && <p className='collection-description'>{occasion.description}</p>}
        {occasion.date && <p className='sample-note'><time dateTime={occasion.date}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(occasion.date))}</time></p>}
      </div>
      {occasion.cover && <figure className="press-occasion-cover"><ResponsivePhoto key={occasion.cover.src} photo={occasion.cover} priority sizes="(max-width: 700px) 95vw, 66vw" /></figure>}
    </section>
    <section className="press-frame press-event-photos" aria-label={`${occasion.name} gallery`}>
      {[occasion.cover, ...gallery].some(photo => photo?.placeholder) && <p className="sample-note">Sample imagery for preview.</p>}
      {gallery.length > 0
        ? <MasonryGallery key={JSON.stringify(gallery.map(photo => photo.src))} photos={gallery} story />
        : <p>Photographs for this collection will be added soon.</p>}
    </section>
    {others.length > 0 && <section className="press-gallery-stories">
      <div className="press-frame">
        <div className="press-section-head"><h2 className="press-heading"><span>More</span><span><em>occasions.</em></span></h2><Link className="press-link" to="/portfolio">All collections <ArrowRight size={17} /></Link></div>
        <PortfolioGrid occasions={others} editorial />
      </div>
    </section>}
    <BookingCallout />
  </>
}

export function About() {
  const studio = useStudioProfile()
  const [space] = usePhotos('about-studio')
  const [photographer] = usePhotos('about-team')
  return <>
    <section className="press-frame interior about-page press-about">
      <div className="about-feature">
        <div className="about-copy"><span className="gold-rule" aria-hidden="true" /><h1>About {studio.name}</h1><p>{studio.introduction}</p></div>
        {space && <figure><ResponsivePhoto key={space.src} photo={space} priority sizes="(max-width: 759px) 90vw, 55vw" />
          {space.placeholder && <figcaption>Studio photograph pending. Sample image shown.</figcaption>}
        </figure>}
      </div>
      <div className="about-feature about-approach">
        {photographer && <figure><ResponsivePhoto key={photographer.src} photo={photographer} sizes="(max-width: 759px) 90vw, 45vw" />
          {photographer.placeholder && <figcaption>Photographer and team photographs pending. Sample image shown.</figcaption>}
        </figure>}
        <div className="about-copy"><span className="gold-rule" aria-hidden="true" /><h2>Our approach</h2><p>{studio.approach}</p></div>
      </div>
    </section>
    <BookingCallout />
  </>
}

export function Contact() {
  const studio = useStudioProfile()
  return <section className="frame interior contact-page">
    <div className="contact-details">
      <span className="gold-rule" aria-hidden="true" />
      <h1>Get in touch.</h1>
      <p>Tell us about your occasion, or visit our studio in {studio.locality}.</p>
      <StudioAddress />
      <ContactLinks />
    </div>
    <div className="booking-panel" id="booking" tabIndex={-1}>
      <h2>Booking enquiry</h2>
      <BookingForm />
    </div>
  </section>
}

export function NotFound() {
  return <section className="frame interior not-found">
    <h1>Page not found</h1>
    <Link className="button button-dark" to="/portfolio">Browse the collections <ArrowRight size={17} /></Link>
  </section>
}






