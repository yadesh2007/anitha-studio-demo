import { useState } from 'react'
import { ArrowUpRight, Camera, Image, Images } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import type { HomepageVisibility, PublicCollections, StudioSettings } from '../config/cms'
import type { Photo } from '../config/galleries'
import { homepageContent } from '../config/homepage'
import { Feedback, Heading, Loading } from './AdminLayout'
import { PhotoBoard } from './PhotoBoard'
import { api, payload, reason, useRecord } from './api'

type PageSection = {
  key: HomepageVisibility
  label: string
  description: string
  photos: Photo[]
  poster?: string
  to: string
  action: string
}

export function HomepageManager() {
  const record = useRecord<PublicCollections>('/homepage')
  const [saving, setSaving] = useState<{ key: HomepageVisibility; visible: boolean }>()
  const [feedback, setFeedback] = useState<{ key: HomepageVisibility; error?: string; notice?: string }>()

  async function change(section: PageSection, visible: boolean) {
    if (!record.data || saving) return
    setSaving({ key: section.key, visible })
    setFeedback(undefined)
    try {
      const { settings } = await api<{ settings: StudioSettings }>('/settings', payload('PATCH', { [section.key]: visible }))
      record.setData({ ...record.data, settings: { ...settings, films: record.data.settings.films } })
      setFeedback({ key: section.key, notice: visible ? 'Saved. Section enabled.' : 'Saved. Hidden from the homepage.' })
    } catch (error) {
      setFeedback({ key: section.key, error: reason(error) })
    } finally {
      setSaving(undefined)
    }
  }

  if (!record.data) return <><Heading title="Homepage Manager" /><Loading error={record.error} retry={record.reload} /></>
  const { settings } = record.data
  const { hero, rooms, stories, space, team, selected, films, enquiry } = homepageContent(record.data)
  const sections: PageSection[] = [
    { key: 'showHero', label: 'Cinematic hero slideshow', description: 'The opening photographs visitors see when they land on the site.', photos: hero, to: '/admin/slides', action: 'Manage slides' },
    { key: 'showViewingRooms', label: '3D viewing rooms', description: 'The scroll-through exhibition uses the first published collection covers in portfolio order.', photos: rooms.flatMap(event => event.cover ?? []), to: '/admin/events', action: 'Manage collections' },
    { key: 'showOccasionStories', label: 'Occasion stories', description: 'A smaller selection of published collection covers below the exhibition.', photos: stories.flatMap(event => event.cover ?? []), to: '/admin/events', action: 'Manage collections' },
    { key: 'showApproach', label: 'Our approach', description: 'The studio introduction and photographs on the homepage. The About page has its own place in the menu.', photos: [team, space].filter((photo): photo is NonNullable<typeof photo> => Boolean(photo)), to: '/admin/studio', action: 'Edit studio details' },
    { key: 'showHighlights', label: 'Selected Photographs', description: 'The swipeable strip of featured photographs above the enquiry banner.', photos: selected, to: '/admin/highlights', action: 'Manage photographs' },
    { key: 'showFilms', label: 'Films & reels', description: 'A link to the films page appears here once a film or reel is published.', photos: [], poster: films.find(film => film.poster)?.poster, to: '/admin/films', action: 'Manage films' },
    { key: 'showEnquiry', label: 'Enquiry section', description: 'The closing photograph and booking button above the footer.', photos: enquiry ? [enquiry] : [], to: '/admin/homepage/enquiry', action: 'Manage banner photo' },
  ]

  return <>
    <Heading title="Homepage Manager" description="Edit sections in the order visitors see them. Visibility changes save automatically.">
      <a className="cms-button" href="/" target="_blank" rel="noreferrer">View homepage <ArrowUpRight size={16} /></a>
    </Heading>
    <ol className="cms-home-sections">
      {sections.map(section => {
        const pending = saving?.key === section.key ? saving : undefined
        const visible = pending?.visible ?? settings[section.key]
        return <li className="cms-box cms-home-section" key={section.key}>
          <div className="cms-home-preview" data-single={section.photos.length < 2}>
            {section.photos.length
              ? section.photos.slice(0, 2).map(photo => <ResponsivePhoto key={photo.src} photo={photo} variant="thumbnail" sizes="280px" />)
              : section.poster ? <img src={section.poster} alt="Published film poster" loading="lazy" />
              : <span><Image size={20} aria-hidden="true" />{section.key === 'showFilms' && films.length ? 'Published film' : 'No preview photograph'}</span>}
          </div>
          <div className="cms-home-info">
            <h2>{section.label}</h2>
            <p>{section.description}</p>
            {feedback?.key === section.key && <Feedback error={feedback.error} notice={feedback.notice} />}
          </div>
          <div className="cms-home-actions">
            <label className="cms-check cms-visibility">
              <input type="checkbox" role="switch" checked={visible} aria-disabled={Boolean(saving)}
                aria-label={`Show ${section.label}`} onChange={event => void change(section, event.target.checked)} />
              {pending ? 'Saving…' : visible ? 'Visible' : 'Hidden'}
            </label>
            <Link className="cms-button" to={section.to}><Images size={16} aria-hidden="true" />{section.action}</Link>
          </div>
        </li>
      })}
    </ol>
  </>
}

export function EnquiryPhoto() {
  return <>
    <Link className="cms-back" to="/admin/homepage">Homepage Manager</Link>
    <Heading title="Enquiry banner" description="Upload a photograph for the booking banner. If this slot is empty, the homepage uses a featured photograph." />
    <section className="cms-box cms-event-form"><h2><Camera size={18} aria-hidden="true" /> Banner photograph</h2>
      <PhotoBoard section="home-enquiry" single />
    </section>
  </>
}
