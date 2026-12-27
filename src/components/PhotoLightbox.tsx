import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Zoom } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import type { Photo } from '../config/galleries'
import { ResponsivePhoto } from './ResponsivePhoto'

export default function PhotoLightbox({ photos, initial, onClose }: { photos: Photo[]; initial: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const carousel = useRef<SwiperInstance>(null)
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)

  useEffect(() => {
    const panel = dialog.current
    if (!panel) return
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panel.showModal()
    const visibility = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      panel.close()
      document.removeEventListener('visibilitychange', visibility)
      trigger?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    if (!playing || zoomed || !visible || photos.length < 2) return
    const timer = window.setTimeout(() => carousel.current?.slideNext(), 3400)
    return () => window.clearTimeout(timer)
  }, [index, playing, zoomed, visible, photos.length])

  function step(direction: number) {
    setPlaying(false)
    carousel.current?.zoom.out()
    if (direction > 0) carousel.current?.slideNext()
    else carousel.current?.slidePrev()
  }

  return (
    <dialog className="lightbox" ref={dialog} aria-label="Photo viewer"
      onCancel={event => { event.preventDefault(); onClose() }}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          step(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}>
      <div className="lightbox-toolbar">
        <span className="lightbox-counter" aria-live={playing ? 'off' : 'polite'}>{index + 1} / {photos.length}</span>
        <div className="lightbox-actions">
          {photos.length > 1 && <button className="icon-button" type="button" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            onClick={() => { carousel.current?.zoom.out(); setPlaying(!playing) }}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>}
          <button className="icon-button" type="button" aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            onClick={() => { setPlaying(false); carousel.current?.zoom.toggle() }}>{zoomed ? <ZoomOut size={21} /> : <ZoomIn size={21} />}</button>
          <button autoFocus className="icon-button" type="button" aria-label="Close photo viewer" onClick={onClose}><X size={23} /></button>
        </div>
      </div>
      <Swiper className="lightbox-swiper" modules={[Zoom]} zoom={{ maxRatio: 2.5 }} rewind initialSlide={initial}
        allowTouchMove={photos.length > 1 || zoomed} speed={reduced ? 0 : 350}
        onSwiper={instance => { carousel.current = instance }}
        onSlideChange={instance => { setIndex(instance.activeIndex); setZoomed(false) }}
        onSliderFirstMove={() => setPlaying(false)}
        onZoomChange={(_, scale) => { setZoomed(scale > 1); if (scale > 1) setPlaying(false) }}>
        {photos.map((photo, i) => <SwiperSlide key={`${photo.src}-${i}`} aria-hidden={index !== i}>
          <div className="swiper-zoom-container">
            {(Math.abs(index - i) <= 1 || Math.abs(index - i) === photos.length - 1) && <ResponsivePhoto photo={photo} variant="full" eager className="lightbox-photo" sizes="(max-width: 720px) 100vw, 85vw" />}
          </div>
        </SwiperSlide>)}
      </Swiper>
      {photos.length > 1 && <div className="lightbox-arrows">
        <button className="icon-button" type="button" aria-label="Previous photograph" onClick={() => step(-1)}><ArrowLeft size={24} /></button>
        <button className="icon-button" type="button" aria-label="Next photograph" onClick={() => step(1)}><ArrowRight size={24} /></button>
      </div>}
    </dialog>
  )
}


