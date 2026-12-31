import { defaultProfile, type StudioProfile } from './studio.ts'
import { occasions } from './galleries.ts'
import type { PhotoCatalog, PhotoEntry } from './photoCatalog.ts'

export interface StudioEvent {
  slug: string
  name: string
  description: string
  date: string
  order: number
  status: 'draft' | 'published' | 'private'
}

export interface StudioFilm {
  id: string
  title: string
  category: string
  url: string
  poster: string
  kind: 'film' | 'reel'
  published: boolean
}

export interface PhotoMatch { photo: PhotoEntry; slug: string; event: string }

export interface EventSummary extends StudioEvent {
  cover?: PhotoEntry
  count: number
}

export const homepageVisibility = {
  showHero: true,
  showViewingRooms: true,
  showOccasionStories: true,
  showApproach: true,
  showHighlights: true,
  showFilms: true,
  showEnquiry: true,
}
export type HomepageVisibility = keyof typeof homepageVisibility

export interface StudioSettings extends Record<HomepageVisibility, boolean> {
  slideSeconds: number
  featuredCount: number
  profile: StudioProfile
  films: StudioFilm[]
}

export interface PublicCollections {
  events: EventSummary[]
  settings: StudioSettings
  catalog: PhotoCatalog
}

export interface MediaItem {
  photo: PhotoEntry
  section: string
  label: string
}

export interface Overview {
  events: EventSummary[]
  totalPhotos: number
  slideCount: number
  recent: MediaItem[]
  settings: StudioSettings
}

export const defaultSettings: StudioSettings = { ...homepageVisibility, slideSeconds: 6.5, featuredCount: 4, profile: defaultProfile, films: [] }
export const defaultEvents: StudioEvent[] = occasions.map(({ slug, name }, i) =>
  ({ slug, name, description: '', date: '', order: (i + 1) * 10, status: 'published' }))
export const galleryId = (slug: string) => slug + '-gallery'
export const coverId = (slug: string) => slug + '-cover'



