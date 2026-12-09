import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { resolveImage } from '../lib/productImages'

export default function ProductImage({ src, alt, className = 'h-12 w-12' }) {
  const [failed, setFailed] = useState(false)
  const url = resolveImage(src)
  useEffect(() => setFailed(false), [src])

  if (!url || failed) {
    return (
      <div className={`flex shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400 ${className}`}>
        <ImageOff className="h-1/3 w-1/3" />
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-md border border-slate-100 bg-white object-contain ${className}`}
    />
  )
}