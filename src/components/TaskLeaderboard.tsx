import { useCallback, useEffect, useRef, useState } from 'react'
import DraggablePanel from './DraggablePanel'

interface PendingStudent {
  id: number
  name: string
  pending: number
  completed: number
  total: number
}

export default function TaskLeaderboard() {
  const [pending, setPending] = useState<PendingStudent[]>([])
  const [activeTaskCount, setActiveTaskCount] = useState(0)
  const openRef = useRef(false)

  const loadData = useCallback(async () => {
    try {
      const countRow = await window.electronAPI.db.get(
        'SELECT COUNT(*) as count FROM tasks WHERE is_active = 1'
      ) as { count: number } | undefined
      const total = countRow?.count || 0
      setActiveTaskCount(total)
      if (total === 0) { setPending([]); return }

      const data = await window.electronAPI.db.all(`
        SELECT s.id, s.name,
          ${total} as total,
          COALESCE(tc.completed, 0) as completed,
          ${total} - COALESCE(tc.completed, 0) as pending
        FROM students s
        LEFT JOIN (
          SELECT student_id, COUNT(*) as completed FROM task_completions
          WHERE task_id IN (SELECT id FROM tasks WHERE is_active = 1)
          GROUP BY student_id
        ) tc ON tc.student_id = s.id
        WHERE s.is_active = 1
          AND COALESCE(tc.completed, 0) < ${total}
        ORDER BY pending DESC, completed ASC
      `) as PendingStudent[]
      setPending(data)
    } catch (e) { console.error(e) }
  }, [])

  const handleOpen = useCallback(() => {
    openRef.current = true
    loadData()
  }, [loadData])

  return (
    <DraggablePanel
      title="待完成任务" icon="✅" buttonLabel="✅ 任务榜"
      buttonClass="bg-pet-mint/50 text-pet-chocolate"
      badge={activeTaskCount > 0 ? `${activeTaskCount}项` : undefined}
      onOpen={handleOpen}
    >
      {pending.length === 0 ? (
        <div className="text-center py-12 text-pet-chocolate/30 text-sm">
          {activeTaskCount === 0 ? '📋 暂无进行中的任务，去设置里发布吧！' : '🎉 所有同学都完成了任务！'}
        </div>
      ) : (
        pending.map((student, i) => {
          const pct = student.total > 0 ? Math.round((student.completed / student.total) * 100) : 0
          return (
            <div key={student.id}
              className={`flex items-center gap-3 px-5 py-2.5 border-b border-pet-peach/10 ${
                student.pending > 2 ? 'bg-state-danger/5' : student.pending > 0 ? 'bg-pet-butter/10' : 'bg-pet-mint/10'
              }`}>
              <span className="w-7 text-center text-sm">
                {i === 0 ? '⚠️' : i === 1 ? '📌' : i === 2 ? '📎' : <span className="text-pet-chocolate/20 text-xs">{i + 1}</span>}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-pet-chocolate truncate">{student.name}</span>
                  <span className={`text-xs font-bold ml-2 ${student.pending > 0 ? 'text-state-danger' : 'text-state-success'}`}>
                    {student.pending > 0 ? `差 ${student.pending} 项` : '✅'}
                  </span>
                </div>
                <div className="h-2 bg-pet-cream rounded-full mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      pct === 100 ? 'bg-gradient-to-r from-pet-mint to-green-400'
                      : pct >= 50 ? 'bg-gradient-to-r from-pet-butter to-pet-peach'
                      : 'bg-gradient-to-r from-state-danger/50 to-state-danger'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[9px] text-pet-chocolate/40 mt-0.5">{student.completed}/{student.total} 已完成</div>
              </div>
            </div>
          )
        })
      )}
    </DraggablePanel>
  )
}
