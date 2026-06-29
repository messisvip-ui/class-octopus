import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface TodayLog {
  id: number
  name: string
  behavior_name: string
  points: number
  created_at: string
}

interface BehaviorStat {
  behavior_name: string
  cnt: number
}

export default function TodayRecordsPanel() {
  const [open, setOpen] = useState(false)
  const [logs, setLogs] = useState<TodayLog[]>([])
  const [stats, setStats] = useState<BehaviorStat[]>([])

  const load = async () => {
    const todayLogs = await window.electronAPI.db.all(`
      SELECT l.id, s.name, l.behavior_name, l.points, l.created_at
      FROM scoring_logs l
      LEFT JOIN students s ON s.id = l.student_id
      WHERE date(l.created_at) = date('now', 'localtime')
      ORDER BY l.id DESC
      LIMIT 80
    `) as TodayLog[]
    const behaviorStats = await window.electronAPI.db.all(`
      SELECT behavior_name, COUNT(*) as cnt
      FROM scoring_logs
      WHERE date(created_at) = date('now', 'localtime')
      GROUP BY behavior_name
      ORDER BY cnt DESC
      LIMIT 6
    `) as BehaviorStat[]
    setLogs(todayLogs)
    setStats(behaviorStats)
  }

  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next) await load()
  }

  useEffect(() => {
    if (!open) return
    const handler = () => {
      void load()
    }
    window.addEventListener('class-data-refresh', handler)
    return () => window.removeEventListener('class-data-refresh', handler)
  }, [open])

  return (
    <>
      <button
        onClick={toggle}
        className="touch-btn bg-white/85 px-4 py-2 text-sm font-bold text-pet-ink shadow-card"
      >
        今日记录
      </button>

      {open && createPortal(
        <aside className="fixed right-4 top-[116px] z-[10020] flex max-h-[calc(100vh-132px)] w-[390px] max-w-[92vw] flex-col overflow-hidden rounded-[8px] border border-pet-line bg-white shadow-float">
          <div className="flex items-center justify-between border-b border-pet-line bg-pet-paper px-4 py-3">
            <div>
              <h2 className="text-base font-black text-pet-ink">今日记录</h2>
              <p className="text-xs font-semibold text-pet-ink/45">上课流水与高频行为</p>
            </div>
            <button onClick={() => setOpen(false)} className="touch-btn h-9 min-h-0 w-9 min-w-0 bg-pet-ink p-0 text-sm text-white">✕</button>
          </div>

          <div className="border-b border-pet-line px-4 py-3">
            <div className="mb-2 text-xs font-bold text-pet-ink/45">今日高频</div>
            <div className="flex flex-wrap gap-2">
              {stats.length ? stats.map(stat => (
                <span key={stat.behavior_name} className="rounded-full bg-pet-mint/20 px-3 py-1 text-xs font-bold text-pet-ink">
                  {stat.behavior_name} · {stat.cnt}
                </span>
              )) : (
                <span className="text-sm font-semibold text-pet-ink/35">今天还没有记录</span>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 touch-scroll">
            {logs.map(log => (
              <div key={log.id} className="mb-2 rounded-[8px] border border-pet-line bg-pet-paper/60 px-3 py-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-pet-ink">{log.name || '未知学生'}</span>
                  <span className={`text-sm font-black ${log.points > 0 ? 'text-state-success' : 'text-state-danger'}`}>
                    {log.points > 0 ? '+' : ''}{log.points}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs font-semibold text-pet-ink/45">
                  <span>{log.behavior_name}</span>
                  <span>{String(log.created_at || '').slice(11, 16)}</span>
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="py-12 text-center text-sm font-semibold text-pet-ink/35">今天还没有加减分记录</div>
            )}
          </div>
        </aside>,
        document.body
      )}
    </>
  )
}
