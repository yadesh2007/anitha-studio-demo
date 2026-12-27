import { useEffect, useRef, useState, type DragEvent } from 'react'
import { CloudUpload, RotateCcw, X } from 'lucide-react'
import { maxAltLength, photoRoutes } from '../config/photoCatalog'
import { preparePhoto } from '../photos/preparePhoto'
import { reason } from './api'

type Job = {
  id: string
  file: File
  url: string
  alt: string
  value: number
  state: 'ready' | 'uploading' | 'complete' | 'failed'
  error?: string
  duplicate?: boolean
}

function send(section: string, data: FormData, progress: (value: number) => void) {
  return new Promise<boolean>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', photoRoutes.admin + '/' + section)
    xhr.timeout = 90_000
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded * 90 / event.total) + 5) }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)?.duplicate === true) } catch { resolve(false) }
        return
      }
      let error = 'Upload failed. Please retry.'
      try { error = JSON.parse(xhr.responseText)?.error || error } catch { /* Non-JSON gateway response. */ }
      reject(new Error(error))
    }
    xhr.onerror = xhr.ontimeout = () => reject(new Error('The upload connection was interrupted. Please retry.'))
    xhr.send(data)
  })
}

export async function uploadPhoto(section: string, file: File, alt = '', replace = '', progress = (_: number) => {}) {
  const optimized = await preparePhoto(file)
  const data = new FormData()
  data.set('photo', optimized.photo, 'photo.webp')
  data.set('thumbnail', optimized.thumbnail, 'thumb.webp')
  data.set('alt', alt)
  if (replace) data.set('replace', replace)
  return send(section, data, progress)
}

export function UploadQueue({ section, single = false, replace = '', onSaved }: {
  section: string; single?: boolean; replace?: string; onSaved: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const urls = useRef(new Set<string>())
  const [jobs, setJobs] = useState<Job[]>([])
  const [working, setWorking] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [limitNotice, setLimitNotice] = useState('')
  useEffect(() => {
    const urlsToRelease = urls.current
    return () => { for (const url of urlsToRelease) URL.revokeObjectURL(url) }
  }, [])

  function add(files: FileList | File[]) {
    if (working) return
    const capacity = single ? 1 : Math.max(0, 100 - jobs.length)
    setLimitNotice(files.length > capacity && !single ? 'Up to 100 files fit in one batch. Clear finished files before adding more.' : '')
    const batch = Array.from(files).slice(0, capacity).map((file): Job => {
      const url = URL.createObjectURL(file)
      urls.current.add(url)
      return { file, url, id: crypto.randomUUID(), alt: '', state: 'ready', value: 0 }
    })
    if (single) jobs.forEach(job => { URL.revokeObjectURL(job.url); urls.current.delete(job.url) })
    setJobs(list => single ? batch : [...list, ...batch])
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    add(event.dataTransfer.files)
  }

  async function run() {
    const pending = jobs.filter(job => job.state === 'ready' || job.state === 'failed')
    setWorking(true)
    let succeeded = false
    let next = 0
    async function worker() {
      while (next < pending.length) {
        const job = pending[next++]!
        const patch = (fields: Partial<Job>) => setJobs(list => list.map(item => item.id === job.id ? { ...item, ...fields } : item))
        patch({ state: 'uploading', value: 3, error: undefined })
        try {
          const duplicate = await uploadPhoto(section, job.file, job.alt, replace, value => patch({ value }))
          succeeded = true
          patch({ state: 'complete', value: 100, duplicate })
        } catch (error) { patch({ state: 'failed', error: reason(error), value: 0 }) }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker))
    setWorking(false)
    if (succeeded) onSaved()
  }

  const pending = jobs.filter(job => job.state === 'ready' || job.state === 'failed').length
  return <div className="cms-upload">
    <button className={`cms-dropzone ${dragging ? 'is-dragging' : ''}`} type="button" disabled={working}
      onClick={() => input.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)} onDrop={drop}>
      <CloudUpload size={25} /><strong>{single ? 'Choose a photograph' : 'Drop photos here or browse files'}</strong>
      <span>JPEG, PNG, WebP, or AVIF. Up to 25 MB each.</span>
    </button>
    <input className="cms-hidden" ref={input} type="file" aria-label={single ? 'Choose photograph' : 'Choose photographs'}
      accept="image/jpeg,image/png,image/webp,image/avif" multiple={!single}
      onChange={event => { if (event.currentTarget.files) add(event.currentTarget.files); event.currentTarget.value = '' }} />
    {limitNotice && <p className='cms-error' role='alert'>{limitNotice}</p>}
    {!!jobs.length && <ul className="cms-jobs">{jobs.map(job => <li key={job.id}>
      <img src={job.url} alt="" loading="lazy" />
      <div><strong>{job.file.name}</strong>
        {job.state === 'complete' ? <small className="cms-success">{job.duplicate ? "Already in this section" : "Uploaded"}</small> : <>
          <input aria-label={`Description for ${job.file.name}`} placeholder="Optional image description" maxLength={maxAltLength}
            disabled={working} value={job.alt} onChange={event => setJobs(list => list.map(item =>
              item.id === job.id ? { ...item, alt: event.target.value } : item))} />
          {job.state === 'uploading' && <progress aria-label={`Uploading ${job.file.name}`} value={job.value} max={100} />}
          {job.error && <small className="cms-error" role="alert">{job.error}</small>}
        </>}
      </div>
      <button className="cms-icon" type="button" disabled={working} aria-label={`Clear ${job.file.name}`} onClick={() => {
        URL.revokeObjectURL(job.url); urls.current.delete(job.url); setJobs(list => list.filter(item => item.id !== job.id))
      }}><X size={16} /></button>
    </li>)}</ul>}
    {(pending > 0 || working) && <button className="cms-button primary" type="button" disabled={working} onClick={() => void run()}>
      {jobs.some(job => job.state === 'failed') ? <RotateCcw size={16} /> : <CloudUpload size={16} />}
      {working ? 'Uploading…' : jobs.some(job => job.state === 'failed') ? `Upload or retry ${pending}` : `Upload ${pending} ${pending === 1 ? 'photo' : 'photos'}`}
    </button>}
  </div>
}


