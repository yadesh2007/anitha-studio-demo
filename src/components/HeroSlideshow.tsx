import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { EffectFade } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import type { PhotoEntry } from '../config/photoCatalog'
import type { EventSummary } from '../config/cms'
import { ResponsivePhoto } from './ResponsivePhoto'

export function HeroSlideshow({ heroPhotos, slideSeconds, events }: { heroPhotos: PhotoEntry[]; slideSeconds: number; events: EventSummary[] }) {
  const hero = useRef<HTMLElement>(null)
  const carousel = useRef<SwiperInstance>(null)
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [foreground, setForeground] = useState(() => !document.hidden)
  const stopped = focused || !visible || !foreground || reduced
  const active = heroPhotos[index]
  const linked = events.find(event => event.slug === active?.eventSlug && event.status === 'published')
  const previews = Array.from({ length: Math.min(2, Math.max(0, heroPhotos.length - 1)) }, (_, offset) => (index + offset + 1) % heroPhotos.length)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: .2 })
    if (hero.current) observer.observe(hero.current)
    const onVisibility = () => setForeground(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', onVisibility) }
  }, [])

  useEffect(() => {
    if (stopped || heroPhotos.length < 2) return
    const timer = window.setTimeout(() => carousel.current?.slideNext(), slideSeconds * 1000)
    return () => window.clearTimeout(timer)
  }, [index, stopped, heroPhotos.length, slideSeconds])

  return (
    <section className={`hero editorial-hero ${previews.length ? 'has-preview' : ''}`} ref={hero} aria-label="Photography slideshow" aria-roledescription="carousel"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div className="hero-stage">
      {heroPhotos.length > 0 && <Swiper className="hero-swiper" modules={[EffectFade]} effect="fade" fadeEffect={{ crossFade: true }}
        speed={reduced ? 0 : 900} rewind allowTouchMove={heroPhotos.length > 1} simulateTouch={false}
        onSwiper={instance => { carousel.current = instance }} onSlideChange={instance => setIndex(instance.activeIndex)}>
        {heroPhotos.map((photo, i) => (
          <SwiperSlide key={photo.src} aria-hidden={index !== i}>
            <ResponsivePhoto photo={photo} priority={i === 0} eager={i === index} className="hero-photo" />
          </SwiperSlide>
        ))}
      </Swiper>}
      <div className="hero-shade" />
      <div className="hero-copy">
        <span className="hero-location">Photography studio · Ambattur, Chennai</span>
        <h1>Every Moment.<br /><em>A Timeless Memory.</em></h1>
        <p key={active?.id} className="hero-caption">{active?.caption || 'Photography that tells your story.'}</p>
        <Link className="button button-ivory" to={linked ? `/portfolio/${linked.slug}` : '/portfolio'}>{linked ? 'View collection' : 'Explore Portfolio'} <ArrowRight size={17} /></Link>
      </div>
      </div>
      {previews.length > 0 && <div className="hero-contact-sheet" aria-label="More featured photographs">
        {previews.map((slide, position) => {
          const photo = heroPhotos[slide]!
          return <button key={position} type="button" aria-label={`Feature ${photo.alt || 'the next photograph'}`} onClick={() => carousel.current?.slideTo(slide)}>
            <ResponsivePhoto key={photo.id} photo={photo} sizes="(max-width: 720px) 24vw, 24vw" eager />
          </button>
        })}
      </div>}
    </section>
  )
}



