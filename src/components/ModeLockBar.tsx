import { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'

export default function ModeLockBar() {
  const settings = useSettingsStore(s => s.settings)
  const setSetting = useSettingsStore(s => s.setSetting)
  const mode = settings['app_mode'] || 'class'
  const locked = settings['screen_locked'] === 'true'
  const [confirmAfterMode, setConfirmAfterMode] = useState(false)

  useEffect(() => {
    if (!confirmAfterMode) return
    const timer = window.setTimeout(() => setConfirmAfterMode(false), 2800)
    return () => clearTimeout(timer)
  }, [confirmAfterMode])

  const toggleMode = () => {
    if (mode === 'class' && !confirmAfterMode) {
      setConfirmAfterMode(true)
      return
    }
    setConfirmAfterMode(false)
    setSetting('app_mode', mode === 'class' ? 'after' : 'class')
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        onClick={toggleMode}
        className={`touch-btn px-4 py-2 text-sm font-bold shadow-card ${
          mode === 'class' ? confirmAfterMode ? 'bg-pet-butter text-pet-ink' : 'bg-pet-mint/45 text-pet-ink' : 'bg-pet-ink text-white'
        }`}
      >
        {mode === 'class' ? confirmAfterMode ? '再次进入课后' : '课堂模式' : '课后管理'}
      </button>
      <button
        onClick={() => setSetting('screen_locked', locked ? 'false' : 'true')}
        className={`touch-btn h-12 w-12 p-0 text-lg shadow-card ${
          locked ? 'bg-state-danger text-white' : 'bg-white/85 text-pet-ink'
        }`}
        title={locked ? '已锁定' : '锁定大屏'}
      >
        {locked ? '🔒' : '🔓'}
      </button>
    </div>
  )
}
