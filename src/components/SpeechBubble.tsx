import { useEffect, useState } from 'react'

interface SpeechBubbleProps {
  message: string
  visible: boolean
  onDismiss: () => void
  duration?: number
}

export default function SpeechBubble({ message, visible, onDismiss, duration = 4000 }: SpeechBubbleProps) {
  const [isShowing, setIsShowing] = useState(false)

  useEffect(() => {
    if (visible) {
      setIsShowing(true)
      const timer = setTimeout(() => {
        setIsShowing(false)
        setTimeout(onDismiss, 300)
      }, duration)
      return () => clearTimeout(timer)
    } else {
      setIsShowing(false)
    }
  }, [visible, duration, onDismiss])

  if (!visible && !isShowing) return null

  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        isShowing
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-2 scale-90'
      }`}
      style={{ bottom: 'calc(100% + 12px)' }}
    >
      <div className="relative bg-white shadow-float rounded-2xl px-5 py-3 max-w-[260px] text-center">
        {/* Pet ear decoration */}
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 flex gap-3">
          <div className="w-3 h-3 bg-pet-peach rounded-full" />
          <div className="w-3 h-3 bg-pet-peach rounded-full" />
        </div>

        <p className="text-sm text-pet-chocolate font-medium leading-relaxed">
          {message}
        </p>
      </div>
      {/* Triangle tail */}
      <div className="w-3.5 h-3.5 bg-white rotate-45 mx-auto -mt-[7px] shadow-float" />
    </div>
  )
}
