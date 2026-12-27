import { useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import { ImageOff } from 'lucide-react'
import type { Photo } from '../config/galleries'

type Props = { photo: Photo; priority?: boolean; eager?: boolean; variant?: "thumbnail" | "full" } &
  Pick<ImgHTMLAttributes<HTMLImageElement>, 'className' | 'sizes'>

export function ResponsivePhoto({ photo, priority, eager, className, variant, sizes = '100vw' }: Props) {
  const [failed, setFailed] = useState(false)
  const [useOriginal, setUseOriginal] = useState(false)
  if (failed) return (
    <span className={`photo-fallback ${className ?? ''}`} role="img" aria-label={`Image unavailable: ${photo.alt}`}
      style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
      <ImageOff size={24} aria-hidden="true" /><span>Image unavailable</span>
    </span>
  )
  const url = (path: string) => path.startsWith('/images/') ? import.meta.env.BASE_URL + path.slice(1) : path
  return (
    <picture className={className} style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
      {photo.avif && variant !== 'thumbnail' && !useOriginal && <source type="image/avif" sizes={sizes}
        srcSet={photo.smallAvif && variant !== "full" ? `${url(photo.smallAvif)} 480w, ${url(photo.avif)} ${photo.width}w` : url(photo.avif)} />}
      <img src={url(variant === "thumbnail" && !useOriginal && photo.small ? photo.small : photo.src)} alt={photo.alt} width={photo.width} height={photo.height}
        srcSet={photo.small && !variant && !useOriginal ? `${url(photo.small)} 480w, ${url(photo.src)} ${photo.width}w` : undefined}
        sizes={sizes} loading={priority || eager ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined}
        decoding={priority ? 'auto' : 'async'} style={{ "--photo-position": photo.position, "--photo-portrait-position": photo.portraitPosition } as CSSProperties}
        onError={() => useOriginal ? setFailed(true) : setUseOriginal(true)} />
    </picture>
  )
}


