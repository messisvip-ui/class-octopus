import { create } from 'zustand'

interface SettingsStore {
  settings: Record<string, string>
  isLoading: boolean
  loadSettings: () => Promise<void>
  getSetting: (key: string, defaultValue?: string) => string
  setSetting: (key: string, value: string) => Promise<void>
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: {},
  isLoading: false,

  loadSettings: async () => {
    set({ isLoading: true })
    try {
      const rows = await window.electronAPI.db.all(
        'SELECT key, value FROM settings'
      ) as Array<{ key: string; value: string }>

      const settings: Record<string, string> = {}
      for (const row of rows) {
        settings[row.key] = row.value
      }
      set({ settings, isLoading: false })
    } catch (e) {
      console.error('Failed to load settings:', e)
      set({ isLoading: false })
    }
  },

  getSetting: (key, defaultValue = '') => {
    return get().settings[key] ?? defaultValue
  },

  setSetting: async (key, value) => {
    await window.electronAPI.db.run(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    )
    set((state) => ({
      settings: { ...state.settings, [key]: value },
    }))
  },
}))
