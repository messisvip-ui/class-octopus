import { useEffect, useState } from 'react'

interface DailyStats {
  date: string
  positive: number
  negative: number
  tasks: number
  total_points: number
}

export default function StatsManager() {
  const [daily, setDaily] = useState<DailyStats[]>([])
  const [range, setRange] = useState<'week' | 'month' | 'all'>('week')
  const [studentId, setStudentId] = useState<number | null>(null)
  const [students, setStudents] = useState<Array<{ id: number; name: string }>>([])
  const [studentStats, setStudentStats] = useState<DailyStats[]>([])

  useEffect(() => {
    loadStats()
    loadStudents()
  }, [range])

  useEffect(() => {
    if (studentId) loadStudentStats()
  }, [studentId, range])

  const loadStudents = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT id, name FROM students WHERE is_active = 1 ORDER BY student_id'
    ) as Array<{ id: number; name: string }>
    setStudents(data)
  }

  const loadStudentStats = async () => {
    if (!studentId) return
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365
    const data = await window.electronAPI.db.all(`
      SELECT
        date(created_at) as date,
        SUM(CASE WHEN points > 0 THEN 1 ELSE 0 END) as positive,
        SUM(CASE WHEN points < 0 THEN 1 ELSE 0 END) as negative,
        0 as tasks,
        SUM(points) as total_points
      FROM scoring_logs
      WHERE student_id = ? AND date(created_at) >= date('now', 'localtime', '-${days} days')
      GROUP BY date(created_at)
      ORDER BY date DESC
    `, [studentId]) as DailyStats[]
    setStudentStats(data)
  }

  const loadStats = async () => {
    try {
      const days = range === 'week' ? 7 : range === 'month' ? 30 : 365
      const data = await window.electronAPI.db.all(`
        SELECT
          date(created_at) as date,
          SUM(CASE WHEN points > 0 THEN 1 ELSE 0 END) as positive,
          SUM(CASE WHEN points < 0 THEN 1 ELSE 0 END) as negative,
          0 as tasks,
          SUM(points) as total_points
        FROM scoring_logs
        WHERE date(created_at) >= date('now', 'localtime', '-${days} days')
        GROUP BY date(created_at)
        ORDER BY date DESC
      `) as Array<{ date: string; positive: number; negative: number; total_points: number }>

      // Add task counts per day
      const taskData = await window.electronAPI.db.all(`
        SELECT date(completed_at) as date, COUNT(*) as tasks
        FROM task_completions
        WHERE date(completed_at) >= date('now', 'localtime', '-${days} days')
        GROUP BY date(completed_at)
      `) as Array<{ date: string; tasks: number }>

      const taskMap: Record<string, number> = {}
      for (const t of taskData) { taskMap[t.date] = t.tasks }

      const merged: DailyStats[] = data.map(d => ({
        ...d,
        tasks: taskMap[d.date] || 0,
      }))

      setDaily(merged)
    } catch (e) { console.error(e) }
  }

  // Totals
  const totalPositive = daily.reduce((s, d) => s + d.positive, 0)
  const totalNegative = daily.reduce((s, d) => s + d.negative, 0)
  const totalTasks = daily.reduce((s, d) => s + d.tasks, 0)
  const totalPoints = daily.reduce((s, d) => s + d.total_points, 0)

  return (
    <div className="space-y-4 max-w-xl">
      <h2 className="text-base font-bold text-pet-chocolate">📊 数据统计</h2>

      {/* Range tabs */}
      <div className="flex gap-1.5">
        {[
          { key: 'week' as const, label: '📅 本周' },
          { key: 'month' as const, label: '📆 本月' },
          { key: 'all' as const, label: '📋 全部' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setRange(tab.key)}
            className={`touch-btn text-xs px-3 py-1.5 rounded-full ${range === tab.key ? 'bg-pet-peach text-white' : 'bg-white text-pet-chocolate/60'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: '正向行为', value: totalPositive, color: 'text-state-success', icon: '👍' },
          { label: '提醒次数', value: totalNegative, color: 'text-state-danger', icon: '👎' },
          { label: '完成任务', value: totalTasks, color: 'text-pet-mint', icon: '✅' },
          { label: '总积分', value: totalPoints, color: 'text-pet-coral', icon: '📊' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-2xl p-3 text-center border border-pet-peach/20">
            <p className="text-2xl mb-1">{card.icon}</p>
            <p className={`text-lg font-bold ${card.color}`}>{card.value > 0 && card.label !== '提醒次数' ? '+' : ''}{card.value}</p>
            <p className="text-[10px] text-pet-chocolate/50">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Daily breakdown */}
      <div className="bg-white rounded-2xl border border-pet-peach/20 overflow-hidden">
        <div className="px-4 py-2 bg-pet-cream/50 text-xs font-bold text-pet-chocolate/60">每日明细</div>
        <div className="max-h-[300px] overflow-y-auto touch-scroll">
          {daily.map(d => (
            <div key={d.date} className="flex items-center gap-3 px-4 py-2 border-b border-pet-peach/10">
              <span className="text-xs text-pet-chocolate/60 w-20 shrink-0">{d.date}</span>
              <span className="text-xs text-state-success w-16">👍 {d.positive || 0}</span>
              <span className="text-xs text-state-danger w-16">👎 {d.negative || 0}</span>
              <span className="text-xs text-pet-mint w-16">✅ {d.tasks || 0}</span>
              <span className={`text-xs font-bold ml-auto ${d.total_points >= 0 ? 'text-state-success' : 'text-state-danger'}`}>
                {d.total_points > 0 ? '+' : ''}{d.total_points || 0}
              </span>
            </div>
          ))}
          {daily.length === 0 && (
            <div className="text-center py-8 text-pet-chocolate/30 text-sm">暂无数据</div>
          )}
        </div>
      </div>

      {/* Per-student breakdown */}
      <div className="bg-white rounded-2xl border border-pet-peach/20 overflow-hidden">
        <div className="px-4 py-2 bg-pet-cream/50 text-xs font-bold text-pet-chocolate/60 flex items-center gap-2">
          <span>👤 个人明细</span>
          <select
            value={studentId || ''}
            onChange={e => setStudentId(e.target.value ? Number(e.target.value) : null)}
            className="text-xs px-2 py-1 bg-white rounded-lg border border-pet-peach/20"
          >
            <option value="">选择学生</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        {studentId ? (
          <div className="max-h-[250px] overflow-y-auto touch-scroll">
            {studentStats.map(d => (
              <div key={d.date} className="flex items-center gap-3 px-4 py-2 border-b border-pet-peach/10">
                <span className="text-xs text-pet-chocolate/60 w-20 shrink-0">{d.date}</span>
                <span className="text-xs text-state-success w-14">👍 {d.positive || 0}</span>
                <span className="text-xs text-state-danger w-14">👎 {d.negative || 0}</span>
                <span className={`text-xs font-bold ml-auto ${d.total_points >= 0 ? 'text-state-success' : 'text-state-danger'}`}>
                  {d.total_points > 0 ? '+' : ''}{d.total_points || 0}
                </span>
              </div>
            ))}
            {studentStats.length === 0 && (
              <div className="text-center py-8 text-pet-chocolate/30 text-sm">该时间段暂无数据</div>
            )}
          </div>
        ) : (
          <div className="text-center py-6 text-pet-chocolate/30 text-sm">👆 请选择一个学生查看个人明细</div>
        )}
      </div>
    </div>
  )
}
