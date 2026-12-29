import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Trash2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { ResponsivePhoto } from '../components/ResponsivePhoto'
import type { PhotoEntry } from '../config/photoCatalog'
import type { StudioEvent } from '../config/cms'
import { Feedback, Loading } from './AdminLayout'
import { api, moveItem, payload, reason, useRecord } from './api'
import { UploadQueue } from './UploadQueue'

export function PhotoBoard({ section, single = false, slides = false, setCover, onChange, events = [] }: {
  section: string; single?: boolean; slides?: boolean; setCover?: boolean; onChange?: () => void; events?: StudioEvent[]
}) {
  const path = '/' + section
  const resource = useRecord<{ photos: PhotoEntry[] }>(path)
  const [selected, setSelected] = useState<string[]>([])
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [replace, setReplace] = useState('')
  const [visible, setVisible] = useState(36)
  const dragFrom = useRef<number | null>(null)
  const { hash } = useLocation()
  const ready = Boolean(resource.data)
  useEffect(() => {
    if (setCover && ready && hash === '#upload') {
      const target = document.getElementById('upload')
      target?.scrollIntoView({ block: 'start' })
      target?.focus({ preventScroll: true })
    }
  }, [hash, ready, setCover])
  const preview = useRef<HTMLDialogElement>(null)
  const [view, setView] = useState<PhotoEntry>()

  async function update(method: string, data: unknown, message: string) {
    setWorking(true); setError(''); setNotice('')
    try {
      const result = await api<{ photos: PhotoEntry[] }>(path, payload(method, data))
      resource.setData(result)
      setSelected(list => list.filter(id => result.photos.some(photo => photo.id === id)))
      setNotice(message)
      onChange?.()
    } catch (error) { setError(reason(error)) }
    finally { setWorking(false) }
  }

  function reorder(from: number, to: number) {
    const photos = resource.data?.photos
    if (!photos || to < 0 || to >= photos.length || from === to || working) return
    void update('PATCH', { action: 'reorder', ids: moveItem(photos, from, to).map(photo => photo.id) }, 'Photo order saved.')
  }

  function remove(ids: string[]) {
    if (ids.length && window.confirm(ids.length === 1 ? 'Delete this photograph from this section?' : `Delete ${ids.length} photographs from this section?`)) {
      void update('DELETE', { ids }, ids.length === 1 ? 'Photograph removed.' : 'Photographs removed.')
    }
  }

  function refresh() {
    api<{ photos: PhotoEntry[] }>(path).then(result => {
      resource.setData(result)
      setNotice('Photographs saved.')
      onChange?.()
    }).catch(error => setError(reason(error)))
  }

  const photos = resource.data?.photos ?? []
  const page = photos.slice(0, visible)
  return <div className="cms-photo-board">
    <Feedback error={error} notice={notice} />
    {!resource.data && <Loading error={resource.error} retry={resource.reload} />}
    {resource.data && <>
      {!photos.length && <p className="cms-empty">No photographs in this section yet.</p>}
      {!!photos.length && <>
        <div className="cms-photo-toolbar">
          {!single && <label className="cms-check"><input type="checkbox"
            checked={!!page.length && page.every(photo => selected.includes(photo.id))}
            onChange={event => setSelected(event.target.checked ? page.map(photo => photo.id) : [])} /> Select visible</label>}
          {!!selected.length && <button className="cms-button danger" type="button" onClick={() => remove(selected)} disabled={working}><Trash2 size={15} /> Delete selected ({selected.length})</button>}
          <span>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</span>
        </div>
        <div className="cms-photo-grid">{page.map((photo, index) => <article key={photo.id} className="cms-photo-card"
          draggable={!single && !working} onDragStart={event => { dragFrom.current = index; event.dataTransfer.setData('text/plain', photo.id) }}
          onDragEnd={() => { dragFrom.current = null }} onDragOver={event => { if (dragFrom.current !== null) event.preventDefault() }}
          onDrop={event => { event.preventDefault(); if (dragFrom.current !== null) reorder(dragFrom.current, index); dragFrom.current = null }}>
          <div className="cms-photo-image">
            <button type="button" draggable={false} className="cms-photo-preview" aria-label={`Preview ${photo.alt}`} onClick={() => { setView(photo); preview.current?.showModal() }}>
              <ResponsivePhoto photo={photo} variant="thumbnail" sizes="(max-width: 650px) 45vw, 230px" />
            </button>
            {!single && <input className="cms-photo-check" type="checkbox" aria-label={`Select ${photo.alt}`} checked={selected.includes(photo.id)}
              onChange={event => setSelected(list => event.target.checked ? [...list, photo.id] : list.filter(id => id !== photo.id))} />}
          </div>
          <div className="cms-photo-detail"><p title={photo.alt}>{photo.alt}</p>
            <div className="cms-photo-actions">
              {!single && <>
                <button className="cms-icon" type="button" title="Move earlier" aria-label={`Move ${photo.alt} earlier`} disabled={working || index === 0} onClick={() => reorder(index, index - 1)}><ArrowUp size={15} /></button>
                <button className="cms-icon" type="button" title="Move later" aria-label={`Move ${photo.alt} later`} disabled={working || index === photos.length - 1} onClick={() => reorder(index, index + 1)}><ArrowDown size={15} /></button>
              </>}
              {setCover && <button className="cms-icon" type="button" title="Set as cover" aria-label={`Set ${photo.alt} as cover`} disabled={working}
                onClick={() => void update('PATCH', { action: 'cover', id: photo.id }, 'Cover updated.')}><ImagePlus size={16} /></button>}
              {slides && <>
                <button className="cms-icon" type="button" title={photo.enabled === false ? 'Enable slide' : 'Disable slide'}
                  aria-label={`${photo.enabled === false ? 'Enable' : 'Disable'} ${photo.alt}`}
                  onClick={() => void update('PATCH', { action: 'enabled', id: photo.id, enabled: photo.enabled === false }, 'Slide visibility saved.')} disabled={working}>
                  {photo.enabled === false ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button className="cms-button small" type="button" disabled={working} onClick={() => setReplace(photo.id)}>Replace</button>
              </>}
              <button className="cms-icon cms-delete" type="button" title="Delete photo" aria-label={`Delete ${photo.alt}`} disabled={working} onClick={() => remove([photo.id])}><Trash2 size={15} /></button>
            </div>
            {photo.enabled === false && <span className="cms-status draft">Disabled</span>}
            {(slides || setCover) && <details className="cms-photo-fields">
              <summary>{slides ? 'Caption and collection' : 'Search tags'}</summary>
              <form key={JSON.stringify([photo.caption, photo.eventSlug, photo.tags])} className="cms-fields" onSubmit={event => {
                event.preventDefault()
                const fields = new FormData(event.currentTarget)
                void update('PATCH', { action: 'details', id: photo.id, caption: String(fields.get('caption') ?? ''),
                  eventSlug: String(fields.get('event') ?? ''), tags: String(fields.get('tags') ?? '').split(',').map(tag => tag.trim()).filter(Boolean) }, 'Photograph details saved.')
              }}>
                {slides && <label>Caption<input name="caption" maxLength={120} defaultValue={photo.caption} /></label>}
                {slides && <label>Linked collection<select name="event" defaultValue={photo.eventSlug ?? ''}>
                  <option value="">Main portfolio</option>{events.map(event => <option key={event.slug} value={event.slug}>{event.name}</option>)}
                </select></label>}
                {setCover && <label>Tags, separated by commas<input name="tags" maxLength={490} defaultValue={photo.tags?.join(', ')} /></label>}
                <button className="cms-button small" type="submit" disabled={working}>Save details</button>
              </form>
            </details>}
          </div>
        </article>)}</div>
        {photos.length > visible && <button className="cms-button" type="button" onClick={() => setVisible(value => value + 36)}>Show more photos</button>}
      </>}
      {replace && <div className="cms-box cms-replacement"><div><strong>Replace slide</strong><button className="cms-button" type="button" onClick={() => setReplace('')}>Cancel</button></div>
        <UploadQueue key={replace} section={section} single replace={replace} onSaved={() => { setReplace(''); refresh() }} /></div>}
      {!replace && <div id={setCover ? 'upload' : undefined} tabIndex={setCover ? -1 : undefined} className="cms-upload-anchor"><UploadQueue section={section} single={single} onSaved={refresh} /></div>}
    </>}
    <dialog className="cms-preview" ref={preview} aria-label="Photograph preview" onClose={() => setView(undefined)}>
      <button className="cms-button" type="button" autoFocus onClick={() => preview.current?.close()}>Close preview</button>
      {view && <img src={view.src} alt={view.alt} />}
    </dialog>
  </div>
}


