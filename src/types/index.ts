export interface Student {
  id: number
  student_id: string
  name: string
  total_points: number
  birthday: string | null
  group_name: string | null
  avatar_path: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export interface ScoringLog {
  id: number
  student_id: number
  behavior_name: string
  behavior_category: string
  action_group_id: string | null
  points: number
  pet_exp_change: number
  pet_health_change: number
  created_at: string
}

export interface PetStatus {
  id: number
  name: string
  level: number
  exp: number
  health: number
  max_health: number
  stage: 'egg' | 'child' | 'adult'
  is_sick: number
  sick_progress: number
  sick_required: number
  total_positive_count: number
  total_negative_count: number
  ai_bubble_threshold: number
  ai_bubble_counter: number
  updated_at: string
}

export interface BehaviorCard {
  id: number
  name: string
  category: 'habits' | 'character'
  points: number
  icon: string
  sort_order: number
  is_active: number
}

export interface Reward {
  id: number
  name: string
  description: string
  required_level: number
  is_unlocked: number
  is_claimed: number
  claimed_at: string | null
  claim_note: string
  unlock_date: string | null
  created_at: string
}

export interface AssetMapping {
  id: number
  stage: string
  state: string
  asset_type: string
  asset_path: string | null
  emoji_fallback: string
}

export interface SoundAsset {
  id: number
  event_name: string
  asset_type: string
  asset_path: string | null
}

export type PetStage = 'egg' | 'child' | 'adult'
export type PetState = 'normal' | 'happy' | 'sick' | 'evolving'

export interface Task {
  id: number
  title: string
  description: string
  category: string
  points: number
  created_at: string
  is_active: number
}

export interface TaskCompletion {
  id: number
  task_id: number
  student_id: number
  completed_at: string
}

export interface ElectronAPI {
  db: {
    query: (sql: string, params?: unknown[]) => Promise<unknown[]>
    run: (sql: string, params?: unknown[]) => Promise<{ changes: number; lastInsertRowid: number | bigint }>
    get: (sql: string, params?: unknown[]) => Promise<unknown>
    all: (sql: string, params?: unknown[]) => Promise<unknown[]>
  }
  clipboard: {
    readText: () => Promise<string>
    parseStudentList: (text: string) => Promise<{
      students: Array<{ student_id: string; name: string; isValid: boolean; error?: string }>
      total: number
      valid: number
      errors: string[]
    }>
  }
  audio: {
    playEffect: (effectName: string, volume?: number) => Promise<{ type: string; path?: string; name?: string; volume?: number }>
    stopAll: () => Promise<{ success: boolean }>
    setVolume: (volume: number) => Promise<{ success: boolean }>
    getSounds: () => Promise<SoundAsset[]>
    saveSound: (effectName: string, sourcePath: string) => Promise<{ success: boolean; path?: string }>
    resetSound: (effectName: string) => Promise<{ success: boolean }>
    previewSound: (effectName: string) => Promise<{ type: string; path?: string; name?: string }>
  }
  files: {
    exportData: () => Promise<{ success: boolean; path?: string; canceled?: boolean }>
    importData: () => Promise<{ success: boolean; canceled?: boolean; error?: string }>
    saveAsset: (stage: string, state: string, sourcePath: string) => Promise<{ success: boolean; path?: string; type?: string }>
    getAssetPath: (stage: string, state: string) => Promise<{ type: string; value: string }>
    resetAsset: (stage: string, state: string) => Promise<{ success: boolean }>
    applyPetPreset: (presetId: string) => Promise<{ success: boolean; path?: string; error?: string }>
    getBackupPath: () => Promise<string>
    readAsDataUrl: (filePath: string) => Promise<{ success: boolean; dataUrl?: string; error?: string }>
  }
  petWindow: {
    toggle: () => Promise<void>
    onMove: (delta: { x: number; y: number }) => void
    savePosition: () => Promise<{ x: number; y: number } | null>
    resize: (scale: number) => Promise<number>
    close: () => Promise<void>
    onStateRequest: (callback: () => unknown) => void
  }
  app: {
    getVersion: () => Promise<string>
    getPlatform: () => string
  }
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
