import { getStore } from '@netlify/blobs'
import { getUser, verifyRequestOrigin } from '@netlify/identity'
import type { Config } from '@netlify/functions'
import { imageSize } from 'image-size'
import { createHash } from 'node:crypto'
import { defaultProfile, publicStudioProfile, type StudioProfile } from '../../src/config/studio.ts'
import {
  initialEntries, maxAltLength, maxPhotoDimension, maxUploadBytes, photoRoutes, photoSections, type PhotoCatalog, type PhotoEntry,
} from '../../src/config/photoCatalog.ts'
import {
  coverId, defaultEvents, defaultSettings, galleryId, type StudioEvent, type StudioSettings, type MediaItem,
} from '../../src/config/cms.ts'

const storeForSite = () => getStore({ name: 'studio-photographs', consistency: 'strong' })
type Store = ReturnType<typeof storeForSite>
type State = { catalog: PhotoCatalog; events: StudioEvent[]; settings: StudioSettings; retired: string[] }
const manifestKey = 'catalog-v2'
const legacyManifestKey = 'catalog'
const metadataKey = '__studio'
const sharedSections = photoSections.filter(section => section.group !== 'Occasions')

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

class DuplicatePhoto extends Error {
  constructor(readonly photo: PhotoEntry) { super('This photo is already in this section.') }
}

const bad = (message: string) => new HttpError(400, message)
const missing = () => new HttpError(404, 'This item was not found.')
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

async function snapshot(store: Store) {
  const result = await store.getWithMetadata(manifestKey, { type: 'json' })
  const legacy = result ? null : await store.get(legacyManifestKey, { type: 'json' })
  const { [metadataKey]: metadata, ...catalog } = (result?.data ?? legacy ?? {}) as PhotoCatalog & { [metadataKey]?: Omit<State, 'catalog'> }
  return {
    state: { catalog, events: metadata?.events ?? defaultEvents, settings: { ...defaultSettings, ...metadata?.settings,
      profile: { ...defaultProfile, ...metadata?.settings?.profile } }, retired: metadata?.retired ?? [] },
    etag: result?.etag,
  }
}

// The first edit atomically copies legacy sections into a new manifest. Legacy deploys cannot read new drafts.
async function change<T>(store: Store, update: (state: State) => T) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { state, etag } = await snapshot(store)
    const draft = structuredClone(state)
    const value = update(draft)
    const { catalog, ...metadata } = draft
    const saved = await store.setJSON(manifestKey, { ...catalog, [metadataKey]: metadata },
      etag ? { onlyIfMatch: etag } : { onlyIfNew: true })
    if (saved.modified) return { state: draft, value }
  }
  throw new HttpError(409, 'Another edit was saved at the same time. Refresh and try again.')
}

function photos(state: State, id: string): PhotoEntry[] {
  const original = photoSections.find(section => section.id === id)
  return state.catalog[id] ?? (original ? initialEntries(original) : [])
}

function section(state: State, id: string) {
  const shared = sharedSections.find(section => section.id === id)
  if (shared) return { ...shared, event: undefined }
  const event = state.events.find(item => galleryId(item.slug) === id || coverId(item.slug) === id)
  if (!event) throw missing()
  return { name: event.name, limit: id === coverId(event.slug) ? 1 : 500, event }
}

function summaries(state: State) {
  return [...state.events].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)).map(event => {
    const gallery = photos(state, galleryId(event.slug))
    return { ...event, cover: photos(state, coverId(event.slug))[0] ?? gallery[0], count: gallery.length }
  })
}

function media(state: State) {
  const unique = new Map<string, MediaItem>()
  const add = (id: string, label: string) => {
    for (const photo of photos(state, id)) if (!unique.has(photo.id)) unique.set(photo.id, { photo, section: id, label })
  }
  for (const event of summaries(state)) {
    add(galleryId(event.slug), event.name)
    add(coverId(event.slug), event.name + ' · Cover')
  }
  for (const section of sharedSections) add(section.id, section.name)
  return [...unique.values()].sort((a, b) => (b.photo.createdAt ?? '').localeCompare(a.photo.createdAt ?? ''))
}

function photoUrl(id: string, photo: string) {
  return `${photoRoutes.image}/${id}/${photo}`
}

function removeUnused(store: Store, state: State, removed: PhotoEntry[]) {
  const referenced = new Set(media(state).map(item => item.photo.id))
  return Promise.all([...new Set(removed.filter(photo => photo.src.startsWith(photoRoutes.image + '/')).map(photo => photo.id))]
    .filter(id => !referenced.has(id))
    .flatMap(id => [`photo/${id}`, `thumb/${id}`])
    .map(key => store.delete(key).catch(() => console.error('Could not remove an unlisted photograph asset.'))))
}

async function body(request: Request) {
  const data: unknown = await request.json().catch(() => null)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad('Enter valid details.')
  return data as Record<string, unknown>
}

function parseProfile(value: unknown): StudioProfile {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad('Enter valid studio details.')
  const data = value as Record<string, unknown>
  const limits: Record<keyof StudioProfile, number> = {
    name: 100, phone: 32, whatsapp: 32, instagram: 500, maps: 500, street: 240,
    locality: 96, region: 96, postalCode: 24, introduction: 1800, approach: 1800,
  }
  const profile = { ...defaultProfile }
  for (const key of Object.keys(limits) as (keyof StudioProfile)[]) {
    const field = data[key]
    if (typeof field !== 'string' || field.trim().length > limits[key]) throw bad('Check the studio field lengths.')
    profile[key] = field.trim()
  }
  if (!profile.name || !profile.street || !profile.locality || !profile.introduction) throw bad('Enter a studio name, address, and introduction.')
  const validPhone = (value: string) => /^\+?[\d ().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))
  if (!validPhone(profile.phone) || !validPhone(profile.whatsapp)) throw bad('Use valid phone and WhatsApp numbers with country codes.')
  profile.whatsapp = profile.whatsapp.replace(/\D/g, '')
  function checkLink(text: string, host: RegExp, label: string) {
    if (!text) return
    const url = URL.parse(text)
    if (!url || url.protocol !== 'https:' || url.username || url.password || !host.test(url.hostname)) {
      throw bad('Enter a valid HTTPS ' + label + ' link.')
    }
  }
  checkLink(profile.instagram, /^(www\.)?instagram\.com$/, 'Instagram')
  checkLink(profile.maps, /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.(com|co\.in|in))$/, 'Google Maps')
  return profile
}

function eventDetails(value: Record<string, unknown>): Omit<StudioEvent, 'slug'> {
  const { name, description = '', date = '', order, status } = value
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) throw bad('Enter an event name of up to 100 characters.')
  if (typeof description !== 'string' || description.length > 2000) throw bad('Keep the description under 2,000 characters.')
  if (typeof date !== 'string' || (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date))) throw bad('Choose a valid date.')
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 0 || order > 1_000_000) throw bad('Enter a display order from 0 to 1,000,000.')
  if (status !== 'draft' && status !== 'published') throw bad('Choose a publication status.')
  return { name: name.trim(), description: description.trim(), date, order, status }
}

function uniqueSlug(name: string, state: State) {
  const base = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') || 'event'
  const used = new Set([...state.events.map(event => event.slug), ...state.retired])
  let slug = base
  for (let number = 2; used.has(slug); number++) slug = `${base}-${number}`
  return slug
}

function findEvent(state: State, slug: string) {
  const event = state.events.find(event => event.slug === slug)
  if (!event) throw missing()
  return event
}

function idList(value: unknown) {
  if (!Array.isArray(value) || value.length > 1000 || !value.every(id => typeof id === 'string') ||
    new Set(value).size !== value.length) throw bad('Select valid photographs.')
  return value as string[]
}

async function eventRequest(request: Request, store: Store, slug?: string) {
  if (request.method === 'GET' && slug) {
    const { state } = await snapshot(store)
    const event = findEvent(state, slug)
    return json({ event, cover: photos(state, coverId(slug))[0], gallery: photos(state, galleryId(slug)) })
  }
  if (request.method === 'POST' && !slug) {
    const requested = await body(request)
    const { value } = await change(store, state => {
      let order = requested.order
      if (order === undefined) {
        const ordered = summaries(state)
        const last = ordered.at(-1)?.order ?? 0
        if (last > 999_990) {
          ordered.forEach((event, index) => { findEvent(state, event.slug).order = (index + 1) * 10 })
          order = (ordered.length + 1) * 10
        } else {
          order = last + 10
        }
      }
      const details = eventDetails({ ...requested, order })
      const event: StudioEvent = { ...details, slug: uniqueSlug(details.name, state), status: 'draft' }
      state.events.push(event)
      return event
    })
    return json({ event: value }, 201)
  }
  if (request.method === 'PATCH' && !slug) {
    const { slugs } = await body(request)
    const order = idList(slugs)
    await change(store, state => {
      if (order.length !== state.events.length || order.some(slug => !state.events.some(event => event.slug === slug))) {
        throw new HttpError(409, 'The event list has changed. Refresh and try again.')
      }
      order.forEach((slug, index) => { findEvent(state, slug).order = (index + 1) * 10 })
    })
    return json({ saved: true })
  }
  if (request.method === 'PATCH' && slug) {
    const patch = await body(request)
    const { value } = await change(store, state => {
      const event = findEvent(state, slug)
      const details = eventDetails({ ...event, ...patch })
      if (details.status === 'published' && !photos(state, galleryId(slug)).length && !photos(state, coverId(slug)).length) {
        throw bad('Add a cover or gallery photograph before publishing.')
      }
      Object.assign(event, details)
      return event
    })
    return json({ event: value })
  }
  if (request.method === 'DELETE' && slug) {
    const { state, value } = await change(store, state => {
      findEvent(state, slug)
      const removed = [...photos(state, galleryId(slug)), ...photos(state, coverId(slug))]
      state.events = state.events.filter(event => event.slug !== slug)
      state.retired.push(slug)
      delete state.catalog[galleryId(slug)]
      delete state.catalog[coverId(slug)]
      return removed
    })
    await removeUnused(store, state, value)
    return json({ deleted: true })
  }
  throw new HttpError(405, 'Method not allowed.')
}

async function readImage(file: FormDataEntryValue | null, maxBytes: number, maxDimension: number) {
  if (!(file instanceof File) || !file.size || file.size > maxBytes) throw bad('Choose a valid photo under the upload limit.')
  const bytes = await file.arrayBuffer()
  try {
    const { type, width, height } = imageSize(new Uint8Array(bytes))
    if (type === 'webp' && width > 0 && height > 0 && width <= maxDimension && height <= maxDimension) return { bytes, width, height }
  } catch { /* Invalid image file. */ }
  throw bad('The optimized photograph could not be read.')
}

async function upload(request: Request, store: Store, id: string) {
  if (Number(request.headers.get('content-length') ?? 0) > maxUploadBytes + 270_000) throw new HttpError(413, 'The upload is too large.')
  const form = await request.formData().catch(() => null)
  if (!form) throw bad('Choose an image to upload.')
  const alt = String(form.get('alt') ?? '').trim()
  const replace = String(form.get('replace') ?? '')
  if (alt.length > maxAltLength) throw bad('The image description is too long.')
  const info = section((await snapshot(store)).state, id)
  const image = await readImage(form.get('photo'), maxUploadBytes, maxPhotoDimension)
  const fingerprint = createHash('sha256').update(new Uint8Array(image.bytes)).digest('hex')
  const thumbnail = form.has('thumbnail') ? await readImage(form.get('thumbnail'), 250_000, 640) : null
  const key = crypto.randomUUID()
  const src = photoUrl(id, key)
  const photo: PhotoEntry = {
    id: key, src, alt: alt || info.name, width: image.width, height: image.height,
    createdAt: new Date().toISOString(), fingerprint,
    ...(thumbnail ? { small: src + '?size=thumb' } : {}),
  }
  try {
    await store.set(`photo/${key}`, image.bytes)
    if (thumbnail) await store.set(`thumb/${key}`, thumbnail.bytes)
    const { state, value: removed } = await change(store, state => {
      const { limit } = section(state, id)
      const before = photos(state, id)
      const duplicate = before.find(item => item.fingerprint === fingerprint)
      if (duplicate) {
        if (replace && replace !== duplicate.id && before.some(item => item.id === replace)) {
          throw new HttpError(409, 'This photo is already in another slot.')
        }
        throw new DuplicatePhoto(duplicate)
      }
      if (replace) {
        const index = before.findIndex(item => item.id === replace)
        const previous = before[index]
        if (!previous) throw missing()
        state.catalog[id] = before.map((item, i) => i === index ? { ...photo, enabled: previous.enabled } : item)
        return [previous]
      }
      if (limit === 1) {
        state.catalog[id] = [photo]
        return before
      }
      if (before.length >= limit) throw new HttpError(409, `This section holds up to ${limit} photos.`)
      state.catalog[id] = [...before, photo]
      return []
    })
    await removeUnused(store, state, removed)
    return json({ photo, photos: photos(state, id) }, 201)
  } catch (error) {
    // Recheck references in case a timed-out write reached storage.
    try { await removeUnused(store, (await snapshot(store)).state, [photo]) } catch { /* Preserve the asset if storage is unavailable. */ }
    if (error instanceof DuplicatePhoto) return json({ photo: error.photo, duplicate: true })
    throw error
  }
}

async function manageSection(request: Request, store: Store, id: string, url: URL) {
  if (request.method === 'GET') {
    const { state } = await snapshot(store)
    section(state, id)
    return json({ photos: photos(state, id) })
  }
  if (request.method === 'POST') return upload(request, store, id)
  if (request.method === 'DELETE') {
    const legacy = url.searchParams.get('id')
    const ids = legacy ? [legacy] : idList((await body(request)).ids)
    if (!ids.length) throw bad('Select photographs to delete.')
    const { state, value } = await change(store, state => {
      section(state, id)
      const before = photos(state, id)
      const remove = new Set(ids)
      state.catalog[id] = before.filter(photo => !remove.has(photo.id))
      return before.filter(photo => remove.has(photo.id))
    })
    await removeUnused(store, state, value)
    return json({ photos: photos(state, id) })
  }
  if (request.method === 'PATCH') {
    const patch = await body(request)
    const { state, value: removed } = await change(store, state => {
      const { event } = section(state, id)
      const before = photos(state, id)
      if (patch.action === 'reorder') {
        const ids = idList(patch.ids)
        const existing = new Map(before.map(photo => [photo.id, photo]))
        if (ids.length !== before.length || ids.some(id => !existing.has(id))) throw new HttpError(409, 'The photographs have changed. Refresh and try again.')
        state.catalog[id] = ids.map(id => existing.get(id)!)
        return []
      }
      const photo = before.find(photo => photo.id === patch.id)
      if (!photo) throw missing()
      if (patch.action === 'cover' && event && id === galleryId(event.slug)) {
        const target = coverId(event.slug)
        const old = photos(state, target)
        const src = photo.src.startsWith(photoRoutes.image + '/') ? photoUrl(target, photo.id) : photo.src
        state.catalog[target] = [{ ...photo, src, small: photo.small && src !== photo.src ? src + '?size=thumb' : photo.small }]
        return old
      }
      if (patch.action === 'enabled' && id === 'home-hero' && typeof patch.enabled === 'boolean') {
        state.catalog[id] = before.map(item => item.id === photo.id ? { ...item, enabled: patch.enabled as boolean } : item)
        return []
      }
      throw bad('Choose a valid action.')
    })
    await removeUnused(store, state, removed)
    return json({ photos: photos(state, id) })
  }
  throw new HttpError(405, 'Method not allowed.')
}

async function serveImage(request: Request, store: Store, id: string, key: string, url: URL) {
  const { state } = await snapshot(store)
  const group = section(state, id)
  const photo = photos(state, id).find(item => item.id === key && item.src.startsWith(photoRoutes.image + '/'))
  if (!photo) throw missing()
  const restricted = group.event?.status === 'draft' || photo.enabled === false
  if (restricted && !(await getUser())?.roles?.includes('admin')) throw missing()
  const small = url.searchParams.get('size') === 'thumb' && photo.small
  const blob = await store.getWithMetadata(`${small ? 'thumb' : 'photo'}/${key}`, { type: 'stream' })
  if (!blob?.data) throw missing()
  const headers = { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff',
    'Cache-Control': restricted ? 'private, no-store' : 'private, no-cache', ...(blob.etag ? { ETag: blob.etag } : {}) }
  if (!restricted && blob.etag && request.headers.get('if-none-match') === blob.etag) return new Response(null, { status: 304, headers })
  return new Response(request.method === 'HEAD' ? null : blob.data, { headers })
}

export default async function handler(request: Request) {
  const url = new URL(request.url)
  const [, , , resource, target, id] = url.pathname.replace(/\/+$/, '').split('/')
  const store = storeForSite()
  try {
    if (!resource && request.method === 'GET') {
      const { state } = await snapshot(store)
      const events = summaries(state).filter(event => event.status === 'published')
      const catalog = Object.fromEntries(sharedSections.map(section => [section.id, photos(state, section.id).filter(photo => photo.enabled !== false)]))
      // Keep the legacy section response available while the new client requests a compact overview.
      if (!url.searchParams.has('overview')) {
        for (const event of events) {
          catalog[galleryId(event.slug)] = photos(state, galleryId(event.slug))
          catalog[coverId(event.slug)] = photos(state, coverId(event.slug))
        }
        return json(catalog)
      }
      return json({ events, catalog, settings: { ...state.settings, profile: publicStudioProfile(state.settings.profile) } })
    }
    if (resource === 'event' && target && request.method === 'GET') {
      const { state } = await snapshot(store)
      const event = summaries(state).find(event => event.slug === target && event.status === 'published')
      if (!event) throw missing()
      return json({ event, gallery: photos(state, galleryId(target)) })
    }
    if (resource === 'image' && target && id && ['GET', 'HEAD'].includes(request.method)) {
      return await serveImage(request, store, target, id, url)
    }
    if (resource !== 'admin') throw missing()
    const user = await getUser()
    if (!user) throw new HttpError(401, 'Sign in to manage photographs.')
    if (!user.roles?.includes('admin')) throw new HttpError(403, 'Administrator access is required.')
    if (!['GET', 'HEAD'].includes(request.method)) {
      try { verifyRequestOrigin(request) } catch { throw new HttpError(403, 'Request origin is not allowed.') }
    }
    if (!target && request.method === 'GET') return json({ email: user.email })
    if (target === 'events') return await eventRequest(request, store, id)
    if (target === 'settings' && request.method === 'PATCH') {
      const { slideSeconds, featuredCount, showHighlights, profile } = await body(request)
      if (typeof slideSeconds !== 'number' || !Number.isFinite(slideSeconds) || slideSeconds < 3 || slideSeconds > 15 ||
        typeof featuredCount !== 'number' || !Number.isInteger(featuredCount) || featuredCount < 1 || featuredCount > 8 ||
        typeof showHighlights !== 'boolean') throw bad('Enter valid website settings.')
      const parsedProfile = profile === undefined ? undefined : parseProfile(profile)
      const { state } = await change(store, state => {
        state.settings = { slideSeconds, featuredCount, showHighlights, profile: parsedProfile ?? state.settings.profile }
      })
      return json({ settings: state.settings })
    }
    if (target === 'overview' && request.method === 'GET') {
      const { state } = await snapshot(store)
      const items = media(state)
      return json({ events: summaries(state), totalPhotos: items.length, slideCount: photos(state, 'home-hero').length,
        recent: items.filter(item => item.photo.createdAt).slice(0, 8), settings: state.settings })
    }
    if (target === 'library' && request.method === 'GET') {
      const { state } = await snapshot(store)
      const term = (url.searchParams.get('q') ?? '').trim().toLowerCase()
      const page = Math.max(1, Math.min(10_000, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1))
      const items = media(state).filter(item => !term || (item.label + ' ' + item.photo.alt).toLowerCase().includes(term))
      return json({ items: items.slice((page - 1) * 36, page * 36), total: items.length })
    }
    if (target) return await manageSection(request, store, target, url)
    throw missing()
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status)
    console.error('Photography CMS request failed', error instanceof Error ? error.message : 'Unknown error')
    return json({ error: 'The photo service is unavailable. Please try again.' }, 503)
  }
}

export const config: Config = {
  path: ['/api/photos', '/api/photos/event/:slug', '/api/photos/admin', '/api/photos/admin/:section',
    '/api/photos/admin/events/:slug', '/api/photos/image/:section/:id'],
}


