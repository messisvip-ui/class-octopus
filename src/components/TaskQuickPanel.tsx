import { useEffect, useState } from 'react'
import { useStudentStore } from '../stores/studentStore'
import { usePetStore } from '../stores/petStore'
import type { Task } from '../types'

export default function TaskQuickPanel() {
  const [tasks, setTasks] = useState<Task[]>([])
  const selectedIds = useStudentStore(s => s.selectedIds)
  const students = useStudentStore(s => s.students)
  const clearSelection = useStudentStore(s => s.clearSelection)
  const addExp = usePetStore(s => s.addExp)

  useEffect(() => {
    loadTasks()
  }, [])

  const loadTasks = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM tasks WHERE is_active = 1 ORDER BY created_at DESC'
    )
    setTasks(data as Task[])
  }

  const handleComplete = async (task: Task) => {
    if (selectedIds.length === 0) return
    const selectedStudents = students.filter(s => selectedIds.includes(s.id))

    for (const student of selectedStudents) {
      // Check if already completed
      const existing = await window.electronAPI.db.get(
        'SELECT id FROM task_completions WHERE task_id = ? AND student_id = ?',
        [task.id, student.id]
      )
      if (!existing) {
        await window.electronAPI.db.run(
          'INSERT INTO task_completions (task_id, student_id) VALUES (?, ?)',
          [task.id, student.id]
        )
        // Award points
        await addExp(task.points, student.name, `完成任务: ${task.title}`)
      }
    }

    clearSelection()
    loadTasks()
    window.dispatchEvent(new CustomEvent('class-data-refresh', { detail: { reason: 'task-complete' } }))
  }

  if (tasks.length === 0) return null

  return (
    <section className="mb-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <h3 className="text-sm font-bold text-pet-ink">任务</h3>
        <span className="text-xs font-semibold text-pet-sage">{tasks.length} 项</span>
      </div>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}
      >
        {tasks.map(task => (
          <button
            key={task.id}
            onClick={() => handleComplete(task)}
            disabled={selectedIds.length === 0}
            className={`
              touch-card flex min-h-[88px] flex-col justify-between border-l-4 border-l-pet-mint p-2.5 text-left
              ${selectedIds.length === 0
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:-translate-y-0.5 hover:shadow-soft active:scale-95 cursor-pointer'
              }
            `}
          >
            <div className="flex items-start justify-between gap-1">
              <span className="text-2xl leading-none">📋</span>
              <span className="rounded-full bg-state-success/10 px-2 py-0.5 text-xs font-bold text-state-success">+{task.points}</span>
            </div>
            <span className="mt-2 line-clamp-2 text-sm font-bold leading-tight text-pet-ink">{task.title}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
