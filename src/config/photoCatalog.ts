import { heroPhotos, highlights, occasions, studioPhotos, type Photo } from './galleries.ts'

export interface PhotoEntry extends Photo {
  id: string
  createdAt?: string
  enabled?: boolean
  fingerprint?: string
  caption?: string
  eventSlug?: string
  tags?: string[]
}

export interface PhotoSection {
  id: string
  name: string
  group: 'Home' | 'Occasions' | 'About'
  limit: number
  initial: Photo[]
}

export const photoSections: PhotoSection[] = [
  { id: 'home-hero', name: 'Homepage slideshow', group: 'Home', limit: 20, initial: heroPhotos },
  { id: 'home-highlights', name: 'Selected photographs', group: 'Home', limit: 24, initial: highlights },
  { id: 'home-enquiry', name: 'Enquiry photograph', group: 'Home', limit: 1, initial: [] },
  ...occasions.flatMap(({ id, name, cover, gallery }): PhotoSection[] => [
    { id: `${id}-gallery`, name: `${name} · Gallery`, group: 'Occasions', limit: 100, initial: gallery },
    { id: `${id}-cover`, name: `${name} · Cover`, group: 'Occasions', limit: 1, initial: [cover] },
  ]),
  { id: 'studio-logo', name: 'Studio logo', group: 'About', limit: 1, initial: [] },
  { id: 'about-studio', name: 'Studio photo', group: 'About', limit: 1, initial: [studioPhotos.space] },
  { id: 'about-team', name: 'Photographer or team photo', group: 'About', limit: 1, initial: [studioPhotos.photographer] },
]

export type PhotoCatalog = Record<string, PhotoEntry[]>

export function initialEntries(section: PhotoSection): PhotoEntry[] {
  return section.initial.map(photo => ({ ...photo, id: photo.src }))
}

export const photoRoutes = {
  catalog: '/api/photos',
  admin: '/api/photos/admin',
  image: '/api/photos/image',
}

export const maxUploadBytes = 2_000_000
export const maxPhotoDimension = 2400
export const maxAltLength = 180



