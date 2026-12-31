import type { PublicCollections } from './cms'

export function homepageContent({ catalog, events, settings }: PublicCollections) {
  const hero = catalog['home-hero'] ?? []
  const seen = new Set(hero.map(photo => photo.src))
  const covers = events.filter(event => {
    if (event.status !== 'published' || !event.cover || seen.has(event.cover.src)) return false
    seen.add(event.cover.src)
    return true
  })
  const roomCount = Math.min(settings.featuredCount, Math.max(2, covers.length - 2))
  const rooms = covers.slice(0, roomCount)
  const stories = covers.slice(roomCount, roomCount + 4)
  const visible = new Set([
    ...hero.map(photo => photo.src),
    ...[...rooms, ...stories].map(event => event.cover?.src),
    catalog['home-enquiry']?.[0]?.src,
  ])
  const featured = (catalog['home-highlights'] ?? []).filter(photo => {
    if (visible.has(photo.src)) return false
    visible.add(photo.src)
    return true
  })
  const enquiry = catalog['home-enquiry']?.[0] ?? (featured.length > 2
    ? featured[0]
    : covers[rooms.length + stories.length]?.cover ?? hero.at(-1) ?? featured[0])
  return {
    hero, rooms, stories, enquiry,
    selected: featured.filter(photo => photo.src !== enquiry?.src),
    space: catalog['about-studio']?.[0],
    team: catalog['about-team']?.[0],
    films: settings.films.filter(film => film.published),
  }
}
