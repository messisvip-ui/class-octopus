import { useCallback } from 'react'
import { playEffect, playCustomSound, setVolume } from '../lib/soundEngine'
import { useSettingsStore } from '../stores/settingsStore'

export function useSound() {
  const getSetting = useSettingsStore(s => s.getSetting)

  const play = useCallback(async (effectName: string) => {
    const soundEnabled = getSetting('sound_enabled', 'true') === 'true'
    if (!soundEnabled) return

    try {
      // Try IPC to get custom sound path or use synthetic
      const result = await window.electronAPI?.audio.playEffect(effectName)
      if (!result) {
        // Fallback: use synthetic directly
        playEffect(effectName)
        return
      }

      if (result.type === 'custom' && result.path) {
        playCustomSound(result.path, result.volume ?? 0.7)
      } else {
        playEffect(effectName)
      }
    } catch {
      // Fallback to local synthetic
      playEffect(effectName)
    }
  }, [getSetting])

  const updateVolume = useCallback((volume: number) => {
    setVolume(volume)
  }, [])

  const toggleMute = useCallback(async () => {
    const currentEnabled = getSetting('sound_enabled', 'true') === 'true'
    const settingsStore = useSettingsStore.getState()
    await settingsStore.setSetting('sound_enabled', String(!currentEnabled))
  }, [getSetting])

  return { play, updateVolume, toggleMute }
}
