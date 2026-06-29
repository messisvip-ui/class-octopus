import { useEffect, useState } from 'react'
import { useSound } from '../hooks/useSound'
import type { SoundAsset } from '../types'

const SOUND_META: Record<string, { icon: string; label: string }> = {
  score_positive: { icon: '🔔', label: '加分' },
  score_negative: { icon: '💧', label: '扣分' },
  level_up:       { icon: '🎉', label: '升级' },
  evolve:         { icon: '✨', label: '进化' },
  sick:           { icon: '😢', label: '生病' },
  heal:           { icon: '💖', label: '治愈' },
  click:          { icon: '👆', label: '点击' },
  daily:          { icon: '🌅', label: '每日问候' },
}

export default function SoundSettings() {
  const [sounds, setSounds] = useState<SoundAsset[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const { play } = useSound()

  useEffect(() => {
    loadSounds()
  }, [])

  const loadSounds = async () => {
    try {
      const data = await window.electronAPI.audio.getSounds()
      setSounds(data as SoundAsset[])
    } catch (e) {
      console.error('Failed to load sounds:', e)
    }
  }

  const handleReplace = async (eventName: string) => {
    try {
      // Open file dialog via Electron
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'audio/*'
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (!file) return

        const result = await window.electronAPI.audio.saveSound(eventName, file.path)
        if (result.success) {
          setMessage(`✅ ${SOUND_META[eventName]?.label || eventName} 音效已替换`)
          loadSounds()
        }
        setTimeout(() => setMessage(null), 2000)
      }
      input.click()
    } catch (e) {
      setMessage(`❌ 替换失败: ${e}`)
      setTimeout(() => setMessage(null), 2000)
    }
  }

  const handlePreview = async (eventName: string) => {
    play(eventName)
  }

  const handleReset = async (eventName: string) => {
    try {
      await window.electronAPI.audio.resetSound(eventName)
      setMessage(`🔄 已恢复默认音效`)
      loadSounds()
      setTimeout(() => setMessage(null), 2000)
    } catch (e) {
      console.error('Failed to reset sound:', e)
    }
  }

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="text-base font-bold text-pet-chocolate">音效管理</h2>
      <p className="text-xs text-pet-chocolate/60">
        点击"替换"选择音频文件（.mp3/.wav/.ogg），或点击"预览"试听
      </p>

      {message && (
        <div className="p-2 bg-pet-mint/30 rounded-xl text-xs text-pet-chocolate animate-fade-in-up">
          {message}
        </div>
      )}

      {sounds.filter(s => SOUND_META[s.event_name]).map(sound => {
        const meta = SOUND_META[sound.event_name]
        const isCustom = sound.asset_type === 'custom'

        return (
          <div key={sound.event_name}
               className="bg-white rounded-2xl p-3 border border-pet-peach/20 flex items-center gap-3">
            <span className="text-2xl">{meta.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-pet-chocolate">{meta.label}</p>
              <p className={`text-xs truncate ${isCustom ? 'text-pet-mint' : 'text-pet-chocolate/40'}`}>
                {isCustom ? '📁 自定义音效' : '🎵 系统合成音效'}
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={() => handlePreview(sound.event_name)}
                className="text-xs touch-btn bg-pet-sky/30 text-pet-chocolate px-2.5 py-1.5 rounded-full hover:bg-pet-sky/50 active:scale-90 transition-all"
              >
                ▶ 预览
              </button>
              <button
                onClick={() => handleReplace(sound.event_name)}
                className="text-xs touch-btn bg-pet-peach/20 text-pet-chocolate px-2.5 py-1.5 rounded-full hover:bg-pet-peach/40 active:scale-90 transition-all"
              >
                📁 替换
              </button>
              {isCustom && (
                <button
                  onClick={() => handleReset(sound.event_name)}
                  className="text-xs touch-btn bg-state-danger/10 text-state-danger px-2.5 py-1.5 rounded-full hover:bg-state-danger/20 active:scale-90 transition-all"
                >
                  恢复默认
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
