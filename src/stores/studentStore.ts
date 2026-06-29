import { create } from 'zustand'
import type { Student } from '../types'

interface StudentStore {
  students: Student[]
  selectedIds: number[]
  isLoading: boolean
  setStudents: (students: Student[]) => void
  toggleSelect: (id: number) => void
  selectAll: () => void
  clearSelection: () => void
  selectByGroup: (groupName: string) => void
  loadStudents: () => Promise<void>
  deleteSelected: () => Promise<void>
  updateStudentAvatar: (id: number, avatarPath: string) => Promise<void>
}

export const useStudentStore = create<StudentStore>((set, get) => ({
  students: [],
  selectedIds: [],
  isLoading: false,

  setStudents: (students) => set({ students }),

  toggleSelect: (id) => {
    const { selectedIds } = get()
    if (selectedIds.includes(id)) {
      set({ selectedIds: selectedIds.filter(sid => sid !== id) })
    } else {
      set({ selectedIds: [...selectedIds, id] })
    }
  },

  selectAll: () => {
    const { students } = get()
    set({ selectedIds: students.filter(s => s.is_active).map(s => s.id) })
  },

  clearSelection: () => set({ selectedIds: [] }),

  selectByGroup: (groupName) => {
    const { students } = get()
    set({
      selectedIds: students
        .filter(s => s.is_active && (s.group_name || '') === groupName)
        .map(s => s.id),
    })
  },

  loadStudents: async () => {
    set({ isLoading: true })
    try {
      const students = await window.electronAPI.db.all(
        'SELECT * FROM students WHERE is_active = 1 ORDER BY COALESCE(group_name, \'\'), student_id'
      ) as Student[]
      set({ students, isLoading: false })
    } catch (e) {
      console.error('Failed to load students:', e)
      set({ isLoading: false })
    }
  },

  deleteSelected: async () => {
    const { selectedIds } = get()
    if (selectedIds.length === 0) return
    for (const id of selectedIds) {
      await window.electronAPI.db.run('DELETE FROM students WHERE id = ?', [id])
    }
    set({ selectedIds: [] })
    get().loadStudents()
  },

  updateStudentAvatar: async (id: number, avatarPath: string) => {
    await window.electronAPI.db.run(
      'UPDATE students SET avatar_path = ? WHERE id = ?',
      [avatarPath, id]
    )
    get().loadStudents()
  },
}))
