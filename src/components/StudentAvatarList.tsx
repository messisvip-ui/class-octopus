import { useEffect, useState } from 'react'
import type { Student } from '../types'
import { useStudentStore } from '../stores/studentStore'
import LocalImg from './LocalImg'

export default function StudentAvatarList() {
  const [students, setStudents] = useState<Student[]>([])
  const loadStudents = useStudentStore(s => s.loadStudents)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM students WHERE is_active = 1 ORDER BY student_id'
    )
    setStudents(data as Student[])
  }

  const handleUpload = async (student: Student) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (ev) => {
      const file = (ev.target as HTMLInputElement).files?.[0]
      if (!file) return
      await window.electronAPI.db.run(
        'UPDATE students SET avatar_path = ? WHERE id = ?',
        [file.path, student.id]
      )
      loadData()
      loadStudents()
    }
    input.click()
  }

  const handleRemove = async (student: Student) => {
    await window.electronAPI.db.run(
      'UPDATE students SET avatar_path = NULL WHERE id = ?',
      [student.id]
    )
    loadData()
    loadStudents()
  }

  const AVATAR_COLORS = [
    'bg-pet-peach', 'bg-pet-mint', 'bg-pet-lavender', 'bg-pet-sky',
    'bg-pet-coral', 'bg-pet-butter', 'bg-pet-chocolate',
  ]

  return (
    <div className="max-h-[300px] overflow-y-auto touch-scroll space-y-1">
      {students.map((student, i) => (
        <div key={student.id} className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-xl border border-pet-peach/10">
          {student.avatar_path ? (
            <LocalImg filePath={student.avatar_path}
              className="w-9 h-9 rounded-full object-cover"
              fallback={<div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>{student.name.slice(-2)}</div>}
            />
          ) : (
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
              {student.name.slice(-2)}
            </div>
          )}
          <span className="flex-1 text-xs text-pet-chocolate font-medium truncate">{student.name}</span>
          <button onClick={() => handleUpload(student)}
            className="text-[10px] touch-btn px-2 py-1 rounded-full bg-pet-peach/20">上传</button>
          {student.avatar_path && (
            <button onClick={() => handleRemove(student)}
              className="text-[10px] touch-btn px-2 py-1 rounded-full bg-state-danger/10 text-state-danger">移除</button>
          )}
        </div>
      ))}
    </div>
  )
}
