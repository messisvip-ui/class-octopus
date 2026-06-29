import { useEffect, useRef, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'

export default function ScreenLockOverlay() {
  const locked = useSettingsStore(s => s.settings['screen_locked'] === 'true')
  const setSetting = useSettingsStore(s => s.setSetting)
  const [progress, setProgress] = useState(0)
  const timerRef = useRef<number | null>(null)
  const startRef = useRef(0)

  useEffect(() => {
    if (!locked) setProgress(0)
  }, [locked])

  const startUnlock = () => {
    startRef.current = Date.now()
    setProgress(0)
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - startRef.current) / 1800) * 100)
      setProgress(pct)
      if (pct >= 100) {
        if (timerRef.current) clearInterval(timerRef.current)
        setSetting('screen_locked', 'false')
      }
    }, 80)
  }

  const cancelUnlock = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setProgress(0)
  }

  if (!locked) return null

  return (
    <div className="fixed inset-0 z-[9500] flex items-center justify-center bg-pet-ink/58 backdrop-blur-sm">
      <div className="w-[min(420px,86vw)] rounded-[8px] bg-white p-5 text-center shadow-float">
        <div className="text-4xl">🔒</div>
        <h2 className="mt-2 text-xl font-black text-pet-ink">大屏已锁定</h2>
        <p className="mt-1 text-sm font-semibold text-pet-ink/55">长按下方按钮 2 秒解锁，防止学生误触。</p>
        <button
          onMouseDown={startUnlock}
          onMouseUp={cancelUnlock}
          onMouseLeave={cancelUnlock}
          onTouchStart={startUnlock}
          onTouchEnd={cancelUnlock}
          className="touch-btn mt-5 w-full bg-pet-ink py-4 text-base font-black text-white"
        >
          长按解锁
        </button>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-pet-line">
          <div className="h-full rounded-full bg-pet-coral transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  )
}
