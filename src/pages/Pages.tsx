import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { BookingForm } from '../components/BookingForm'
import { ContactLinks, StudioAddress } from '../components/Footer'
import { MasonryGallery, PortfolioGrid } from '../components/Galleries'
import { HeroSlideshow } from '../components/HeroSlideshow'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import { PhotoSearch } from '../components/PhotoSearch'
import { useEventPhotos, usePhotos, usePublicCatalog, useStudioProfile } from '../photos/PhotoCatalog'

function BookingCallout() {
  return <section className="booking-callout">
    <div className="frame callout-inner">
      <div><h2>Ready to tell your story?</h2><p>Tell us what you have in mind.</p></div>
      <Link to="/contact#booking" className="button button-outline">Book Now <ArrowUpRight size={17} /></Link>
    </div>
  </section>
}

export function Home() {
  const studio = useStudioProfile()
  const heroPhotos = usePhotos('home-hero')
  const highlights = usePhotos('home-highlights')
  const { events, settings } = usePublicCatalog()
  const featured = events.slice(0, settings.featuredCount)
  return <>
    <HeroSlideshow key={JSON.stringify(heroPhotos.map(photo => photo.src))} heroPhotos={heroPhotos} slideSeconds={settings.slideSeconds} events={events} />
    <section id="studio-introduction" className="studio-intro">
      <span className="gold-rule" aria-hidden="true" />
      <h2>The moments that stay.</h2>
      <p>{studio.introduction}</p>
    </section>
    <section className="collections-section">
      <div className="frame">
        <div className="section-heading">
          <h2>Explore the collections.</h2>
          <Link className="text-link" to="/portfolio">View portfolio <ArrowRight size={17} /></Link>
        </div>
        <PortfolioGrid occasions={featured} editorial />
      </div>
    </section>
    {settings.showHighlights && highlights.length > 0 && <section className="highlights-section">
      <div className="frame highlights-layout">
        <div className="highlight-copy"><h2>Selected <br />Highlights.</h2><span className="gold-rule" aria-hidden="true" />
          {highlights.some(photo => photo?.placeholder) && <p>Sample imagery for preview.</p>}
        </div>
        <MasonryGallery photos={highlights} highlights />
      </div>
    </section>}
    {!!settings.films?.length && <section className="frame cinematic-film-promo"><div><h2>Celebrations in motion.</h2><p>Films and short stories from the studio.</p></div><Link className="text-link" to="/films">Watch films <ArrowRight size={17} /></Link></section>}
    <BookingCallout />
  </>
}

export function Portfolio() {
  const { events: occasions, loading, error } = usePublicCatalog()
  return <>
    <section className="frame interior portfolio-page">
      <div className="page-heading">
        <span className="gold-rule" aria-hidden="true" />
        <h1>Photography collections</h1>
        <p>Choose an occasion to explore its gallery.</p>
        {occasions.some(({ cover }) => cover?.placeholder) &&
          <p className="sample-note">Sample imagery for preview. Services pending studio confirmation.</p>}
      </div>
      {loading && <p role='status'>Loading collections…</p>}
      {error && <p role='status'>Collections are temporarily unavailable.</p>}
      <PhotoSearch />
      <PortfolioGrid occasions={occasions} />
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
    <section className="occasion-hero">
      {occasion.cover && <ResponsivePhoto key={occasion.cover.src} photo={occasion.cover} priority className="occasion-hero-photo" />}
      <div className="occasion-hero-copy frame">
        <Link className="text-link" to="/portfolio"><ArrowLeft size={16} /> Back to portfolio</Link>
        <h1>{occasion.name}</h1>
      </div>
    </section>
    <section className="frame gallery-section" aria-label={`${occasion.name} gallery`}>
      {occasion.description && <p className='collection-description'>{occasion.description}</p>}
      {occasion.date && <p className='sample-note'><time dateTime={occasion.date}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(occasion.date))}</time></p>}
      {[occasion.cover, ...gallery].some(photo => photo?.placeholder) && <p className="sample-note">Sample imagery for preview.</p>}
      {gallery.length > 0
        ? <MasonryGallery key={JSON.stringify(gallery.map(photo => photo.src))} photos={gallery} />
        : <p>Photographs for this collection will be added soon.</p>}
    </section>
    {others.length > 0 && <section className="related">
      <div className="frame">
        <div className="section-heading"><h2>Explore another occasion.</h2><Link className="text-link" to="/portfolio">All collections <ArrowRight size={17} /></Link></div>
        <PortfolioGrid occasions={others} />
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
    <section className="frame interior about-page">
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






