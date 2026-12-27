import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { EffectFade } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import type { Photo } from '../config/galleries'
import { ResponsivePhoto } from './ResponsivePhoto'

export function HeroSlideshow({ heroPhotos, slideSeconds }: { heroPhotos: Photo[]; slideSeconds: number }) {
  const hero = useRef<HTMLElement>(null)
  const carousel = useRef<SwiperInstance>(null)
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [foreground, setForeground] = useState(() => !document.hidden)
  const stopped = paused || focused || !visible || !foreground || reduced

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
    <section className="hero" ref={hero} aria-label="Photography slideshow" aria-roledescription="carousel"
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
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
        <h1>Every Moment.<br /><em>A Timeless Memory.</em></h1>
        <p>Photography that tells your story.</p>
        <Link className="button button-ivory" to="/portfolio">Explore Portfolio <ArrowRight size={17} /></Link>
      </div>
      {heroPhotos.length > 1 && <div className="hero-controls" role="group" aria-label="Slideshow controls">
        {!reduced && <button type="button" className="hero-pause" aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
          onClick={() => setPaused(value => !value)}>{paused ? <Play size={15} /> : <Pause size={15} />}</button>}
        <div className="hero-indicators">{heroPhotos.map((photo, i) => <button key={photo.src} type="button"
          aria-label={`Show photograph ${i + 1}`} aria-current={i === index ? 'true' : undefined}
          onClick={() => carousel.current?.slideTo(i)}><span /></button>)}</div>
      </div>}
    </section>
  )
}



