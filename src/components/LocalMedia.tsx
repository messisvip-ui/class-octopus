import { useEffect, useState } from 'react'

interface LocalMediaProps {
  filePath: string | null | undefined
  mediaType?: string | null
  className?: string
  style?: React.CSSProperties
  fallback?: React.ReactNode
}

export default function LocalMedia({ filePath, mediaType, className, style, fallback }: LocalMediaProps) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!filePath) {
      setSrc(null)
      setError(false)
      return
    }

    let cancelled = false
    window.electronAPI.files.readAsDataUrl(filePath).then(result => {
      if (cancelled) return
      if (result.success && result.dataUrl) {
        setSrc(result.dataUrl)
        setError(false)
      } else {
        setError(true)
      }
    }).catch(() => {
      if (!cancelled) setError(true)
    })

    return () => { cancelled = true }
  }, [filePath])

  if (!filePath || error || !src) {
    return <>{fallback || null}</>
  }

  if (mediaType?.includes('video')) {
    return (
      <video
        src={src}
        className={className}
        style={style}
        autoPlay
        loop
        muted
        playsInline
      />
    )
  }

  return <img src={src} className={className} style={style} />
}
