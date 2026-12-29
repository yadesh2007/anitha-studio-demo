import { heroPhotos, occasions } from './galleries.ts'
import { studio } from './studio.ts'

export interface PageMetadata {
  title: string
  description: string
  image?: string
  imageAlt?: string
  noindex?: boolean
}

const home = heroPhotos[0]
const withImage = (title: string, description: string, photo = home): PageMetadata =>
  ({ title, description, image: photo?.src, imageAlt: photo?.alt })

export const pageMetadata: Record<string, PageMetadata> = {
  '/': withImage(`${studio.name} | Photography in ${studio.locality}`, 'Explore photography collections and enquire with Anitha Studio in Ambattur, Chennai.'),
  '/portfolio': withImage(`Photography Collections | ${studio.name}`, 'Browse occasion-based galleries, from wedding photography to portraits, family celebrations and corporate events.'),
  '/about': withImage(`About | ${studio.name}`, 'Get to know Anitha Studio, a photography studio in Ambattur, Chennai, and read about its approach to photography.'),
  '/admin': { title: 'Photo Manager | Anitha Studio', description: 'Manage studio photography.', noindex: true },
  '/films': withImage('Films & Reels | Anitha Studio', 'Watch published films and reels from Anitha Studio.'),
  '/client': { title: 'Client Gallery | Anitha Studio', description: 'Open a studio client gallery.', noindex: true },
  '/enquiry': withImage('Photography Enquiries | Anitha Studio', 'Prepare a photography enquiry for Anitha Studio.'),
  '/contact': withImage(`Contact & Booking | ${studio.name}`, 'Contact Anitha Studio by phone or WhatsApp, get directions to the Ambattur studio, or prepare a photography enquiry.'),
  ...Object.fromEntries(occasions.map(occasion => [`/portfolio/${occasion.slug}`, withImage(
    `${occasion.name} | ${studio.name}`, `Explore the ${occasion.name} collection and enquire with ${studio.name} in ${studio.locality}.`, occasion.cover,
  )])),
}

export const notFoundMetadata: PageMetadata = {
  title: `Page not found | ${studio.name}`,
  description: 'Browse photography collections at Anitha Studio.',
  noindex: true,
}

export function metadataTags(data: PageMetadata, pathname: string, origin = '', brand = studio.name) {
  const base = origin.replace(/\/$/, '')
  const tag = (key: string, value: string, property = false) => ({ key, value, property })
  return [
    tag('description', data.description), tag('og:type', 'website', true),
    tag('og:site_name', brand, true), tag('og:locale', 'en_IN', true),
    tag('og:title', data.title, true), tag('og:description', data.description, true),
    ...(data.image ? [tag('og:image', base + data.image, true), tag('og:image:alt', data.imageAlt ?? '', true)] : []),
    ...(base && !data.noindex ? [tag('og:url', base + pathname, true)] : []),
    ...(data.noindex ? [tag('robots', 'noindex')] : []),
  ]
}


