import { useEffect, useState } from 'react'

interface LocalImgProps {
  filePath: string | null | undefined
  className?: string
  style?: React.CSSProperties
  fallback?: React.ReactNode
}

// Loads local images via IPC → data URL, bypassing protocol issues
export default function LocalImg({ filePath, className, style, fallback }: LocalImgProps) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!filePath) {
      setSrc(null)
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

  return <img src={src} className={className} style={style} />
}
