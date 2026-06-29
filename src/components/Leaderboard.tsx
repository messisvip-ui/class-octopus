import { useCallback, useEffect, useRef, useState } from 'react'
import DraggablePanel from './DraggablePanel'

interface StudentRank {
  name: string
  id: number
  positive_count: number
  negative_count: number
  total_points: number
}

export default function Leaderboard() {
  const [rankings, setRankings] = useState<StudentRank[]>([])
  const [sortBy, setSortBy] = useState<'positive' | 'total' | 'negative'>('positive')
  const [isOpen, setIsOpen] = useState(false)
  const openRef = useRef(false)

  const loadRankings = useCallback(async () => {
    try {
      // Use proper SQL aggregation - no manual ID mapping
      const data = await window.electronAPI.db.all(`
        SELECT
          s.id, s.name,
          s.total_points,
          COALESCE(pos.cnt, 0) as positive_count,
          COALESCE(neg.cnt, 0) as negative_count
        FROM students s
        LEFT JOIN (
          SELECT student_id, COUNT(*) as cnt FROM scoring_logs WHERE points > 0 GROUP BY student_id
        ) pos ON pos.student_id = s.id
        LEFT JOIN (
          SELECT student_id, COUNT(*) as cnt FROM scoring_logs WHERE points < 0 GROUP BY student_id
        ) neg ON neg.student_id = s.id
        WHERE s.is_active = 1
        ORDER BY
          CASE WHEN ? = 'positive' THEN COALESCE(pos.cnt, 0) END DESC,
          CASE WHEN ? = 'total' THEN s.total_points END DESC,
          CASE WHEN ? = 'negative' THEN COALESCE(neg.cnt, 0) END DESC
      `, [sortBy, sortBy, sortBy]) as StudentRank[]

      setRankings(data)
    } catch (e) { console.error(e) }
  }, [sortBy])

  // Reload when sort changes IF panel is open
  useEffect(() => {
    if (openRef.current) loadRankings()
  }, [sortBy, loadRankings])

  const handleOpen = useCallback(() => {
    openRef.current = true
    setIsOpen(true)
    loadRankings()
  }, [loadRankings])

  const maxVal = rankings.length > 0 ? Math.max(1,
    sortBy === 'positive' ? rankings[0]?.positive_count || 1
    : sortBy === 'total' ? Math.max(1, ...rankings.map(r => Math.abs(r.total_points)))
    : rankings[0]?.negative_count || 1
  ) : 1

  const getBarValue = (s: StudentRank) => {
    if (sortBy === 'positive') return s.positive_count
    if (sortBy === 'total') return Math.abs(s.total_points)
    return s.negative_count
  }

  return (
    <DraggablePanel
      title="班级贡献榜" icon="🏆" buttonLabel="🏆 贡献榜"
      buttonClass="bg-pet-butter/80 text-pet-chocolate"
      onOpen={handleOpen}
    >
      <div className="flex gap-1.5 px-4 py-2.5 bg-pet-cream/60">
        {([['positive','🌟 正向'],['total','📊 总积分'],['negative','⚠️ 提醒']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setSortBy(key)}
            className={`flex-1 touch-btn text-[11px] px-2 py-2 rounded-xl text-center transition-all ${
              sortBy === key ? 'bg-pet-peach text-white shadow-soft' : 'bg-white text-pet-chocolate/60'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {rankings.map((s, i) => {
        const barW = (getBarValue(s) / maxVal) * 100
        return (
          <div key={s.id}
            className={`flex items-center gap-3 px-5 py-2.5 border-b border-pet-peach/10 ${i < 3 ? 'bg-pet-butter/15' : ''}`}>
            <span className="w-7 text-center font-bold text-sm">
              {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : <span className="text-pet-chocolate/25 text-xs">{i + 1}</span>}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-pet-chocolate truncate">{s.name}</span>
                <span className={`text-xs font-bold ml-2 shrink-0 ${sortBy === 'negative' ? 'text-state-danger' : 'text-pet-coral'}`}>
                  {sortBy === 'positive' ? `👍 ${s.positive_count}`
                   : sortBy === 'negative' ? `👎 ${s.negative_count}`
                   : `${s.total_points > 0 ? '+' : ''}${s.total_points}分`}
                </span>
              </div>
              <div className="h-1.5 bg-pet-cream rounded-full mt-1 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    sortBy === 'negative' ? 'bg-gradient-to-r from-state-danger/50 to-state-danger'
                    : 'bg-gradient-to-r from-pet-peach to-pet-coral'
                  }`}
                  style={{ width: `${barW}%` }}
                />
              </div>
            </div>
          </div>
        )
      })}
      {rankings.length === 0 && (
        <div className="text-center py-10 text-pet-chocolate/30 text-sm">📋 暂无数据，先给学生加减分吧！</div>
      )}
    </DraggablePanel>
  )
}
