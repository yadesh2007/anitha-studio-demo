import { useEffect, useState } from 'react'
import { photoRoutes } from '../config/photoCatalog'

export class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

export async function api<T>(path = '', options?: RequestInit): Promise<T> {
  const response = await fetch(photoRoutes.admin + path, options)
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new RequestError(data?.error ?? 'The photo manager is unavailable. Please try again.', response.status)
  }
  return data as T
}

export const payload = (method: string, data: unknown): RequestInit =>
  ({ method, body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } })

export const reason = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.'

export function useRecord<T>(path: string) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ path, data })
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, error: reason(error) })
    })
    return () => controller.abort()
  }, [path, version])
  return {
    data: result?.path === path ? result.data : undefined,
    error: result?.path === path ? result.error : undefined,
    reload: () => { setResult(undefined); setVersion(value => value + 1) },
    setData: (data: T) => setResult({ path, data }),
  }
}

export function moveItem<T>(items: T[], from: number, to: number) {
  const copy = [...items]
  const [item] = copy.splice(from, 1)
  if (item !== undefined) copy.splice(to, 0, item)
  return copy
}
