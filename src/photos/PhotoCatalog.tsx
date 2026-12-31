import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { occasions } from '../config/galleries'
import { defaultEvents, defaultSettings, type PublicCollections } from '../config/cms'
import { initialEntries, photoRoutes, photoSections, type PhotoEntry } from '../config/photoCatalog'
import { searchPhotographs } from '../config/photoSearch'

type CatalogState = PublicCollections & { loading: boolean; error: boolean }
const empty: CatalogState = { catalog: {}, events: [], settings: defaultSettings, loading: true, error: false }
const CatalogContext = createContext<CatalogState>(empty)
const staticDemo = import.meta.env.VITE_STATIC_DEMO === 'true'
const bundled = {
  catalog: Object.fromEntries(photoSections.map(section => [section.id, initialEntries(section)])),
  events: defaultEvents.map((event, i) => ({ ...event, cover: occasions[i]?.cover && {
    ...occasions[i]!.cover, id: occasions[i]!.cover.src,
  }, count: occasions[i]?.gallery.length ?? 0 })),
  settings: staticDemo ? { ...defaultSettings, showApproach: false, showHighlights: false } : defaultSettings,
}
export const searchSamplePhotographs = (query: string) => searchPhotographs(query, bundled.events, slug => bundled.catalog[`${slug}-gallery`] ?? [])

export function PhotoCatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<CatalogState>(() => staticDemo ? { ...bundled, loading: false, error: false } : empty)
  const { pathname } = useLocation()
  const isAdmin = /^\/admin(?:\/|$)/i.test(pathname)

  useEffect(() => {
    if (isAdmin || staticDemo) return
    const controller = new AbortController()
    fetch(photoRoutes.catalog + '?overview=1', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async response => {
        if (!response.ok) throw new Error('Photo catalog is unavailable.')
        const data: PublicCollections = await response.json()
        if (!controller.signal.aborted) setCatalog({ ...data, loading: false, error: false })
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog({ ...(import.meta.env.DEV ? bundled : empty), loading: false, error: !import.meta.env.DEV })
      })
    return () => controller.abort()
  }, [isAdmin])

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>
}

export const usePublicCatalog = () => useContext(CatalogContext)
export const useStudioProfile = () => usePublicCatalog().settings.profile ?? defaultSettings.profile
export const usePhotos = (section: string) => usePublicCatalog().catalog[section] ?? []
export const useOccasions = () => usePublicCatalog().events
export function useHasSamplePhotos() {
  const { catalog, events } = usePublicCatalog()
  return events.some(event => event.cover?.placeholder) || Object.values(catalog).some(entries => entries.some(photo => photo.placeholder))
}

type EventPhotos = { slug: string; photos?: PhotoEntry[]; missing?: boolean; error?: boolean }

export function useEventPhotos(slug?: string): EventPhotos | undefined {
  const [result, setResult] = useState<EventPhotos>()
  useEffect(() => {
    if (!slug || staticDemo) return
    const controller = new AbortController()
    fetch(`${photoRoutes.catalog}/event/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async response => {
        if (response.status === 404) { setResult({ slug, missing: true }); return }
        if (!response.ok) throw new Error('Gallery unavailable.')
        const { gallery } = await response.json() as { gallery: PhotoEntry[] }
        if (!controller.signal.aborted) setResult({ slug, photos: gallery })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult(import.meta.env.DEV && bundled.catalog[slug + '-gallery']
          ? { slug, photos: bundled.catalog[slug + '-gallery'] } : { slug, error: true })
      })
    return () => controller.abort()
  }, [slug])
  if (staticDemo && slug) {
    const photos = bundled.catalog[slug + '-gallery']
    return photos ? { slug, photos } : { slug, missing: true }
  }
  return result?.slug === slug ? result : undefined
}

