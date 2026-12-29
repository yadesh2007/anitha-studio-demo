import type { EventSummary, PhotoMatch } from './cms.ts'
import type { PhotoEntry } from './photoCatalog.ts'

const stopWords = new Set(['a', 'an', 'and', 'for', 'from', 'in', 'me', 'of', 'photos', 'photographs', 'show', 'the', 'with'])
const terms = (value: string) => value.normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
const stem = (word: string) => word.length > 4 ? word.replace(/s$/, '') : word

export function searchPhotographs(query: string, events: EventSummary[], gallery: (slug: string) => PhotoEntry[]): PhotoMatch[] {
  const words = [...new Set(terms(query).filter(token => !stopWords.has(token)).map(stem))].slice(0, 10)
  if (!words.length) return []
  const matches: { result: PhotoMatch; score: number }[] = []
  for (const event of events) {
    if (event.status !== 'published') continue
    const context = new Set(terms(`${event.name} ${event.description}`).map(stem))
    for (const photo of gallery(event.slug)) {
      if (photo.enabled === false) continue
      const details = new Set(terms([photo.alt, ...(photo.tags ?? [])].join(' ')).map(stem))
      if (!words.every(word => details.has(word) || context.has(word))) continue
      matches.push({ result: { photo, slug: event.slug, event: event.name }, score: words.filter(word => details.has(word)).length })
    }
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, 36).map(item => item.result)
}
