import { create } from 'zustand'
import { usePetStore } from './petStore'
import { useStudentStore } from './studentStore'
import type { PetStatus } from '../types'

interface UndoEntry {
  studentId: number
  points: number
  behaviorName: string
}

export interface UndoAction {
  id: string
  label: string
  createdAt: number
  expiresAt: number
  beforePetStatus: PetStatus
  entries: UndoEntry[]
}

interface UndoStore {
  lastAction: UndoAction | null
  setLastAction: (action: UndoAction) => void
  clearLastAction: () => void
  undoLastAction: () => Promise<boolean>
}

export const useUndoStore = create<UndoStore>((set, get) => ({
  lastAction: null,

  setLastAction: (action) => set({ lastAction: action }),

  clearLastAction: () => set({ lastAction: null }),

  undoLastAction: async () => {
    const action = get().lastAction
    if (!action || Date.now() > action.expiresAt) {
      set({ lastAction: null })
      return false
    }

    const p = action.beforePetStatus
    await window.electronAPI.db.run(
      `UPDATE pet_status SET
        name = ?, level = ?, exp = ?, health = ?, max_health = ?, stage = ?,
        is_sick = ?, sick_progress = ?, sick_required = ?,
        total_positive_count = ?, total_negative_count = ?, ai_bubble_threshold = ?,
        ai_bubble_counter = ?, updated_at = datetime('now', 'localtime')
      WHERE id = 1`,
      [
        p.name, p.level, p.exp, p.health, p.max_health, p.stage,
        p.is_sick, p.sick_progress, p.sick_required,
        p.total_positive_count, p.total_negative_count, p.ai_bubble_threshold,
        p.ai_bubble_counter,
      ]
    )

    for (const entry of action.entries) {
      await window.electronAPI.db.run(
        'UPDATE students SET total_points = total_points - ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?',
        [entry.points, entry.studentId]
      )
    }

    const deleted = await window.electronAPI.db.run(
      'DELETE FROM scoring_logs WHERE action_group_id = ?',
      [action.id]
    )

    if (!deleted.changes) {
      for (const entry of action.entries) {
        await window.electronAPI.db.run(
          `DELETE FROM scoring_logs
           WHERE id IN (
             SELECT id FROM scoring_logs
             WHERE student_id = ? AND behavior_name = ?
             ORDER BY id DESC LIMIT 1
           )`,
          [entry.studentId, entry.behaviorName]
        )
      }
    }

    await usePetStore.getState().loadPetStatus()
    await usePetStore.getState().loadRewards()
    await useStudentStore.getState().loadStudents()
    window.dispatchEvent(new CustomEvent('class-data-refresh', { detail: { reason: 'undo' } }))
    set({ lastAction: null })
    return true
  },
}))
