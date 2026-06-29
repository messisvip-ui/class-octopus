import { useEffect, useState } from 'react'
import type { Student } from '../types'

interface SummaryRow extends Student {
  positive_count: number
  negative_count: number
  top_positive: string
  top_negative: string
}

function buildSummary(row: SummaryRow) {
  const positives = Number(row.positive_count || 0)
  const negatives = Number(row.negative_count || 0)
  const highlight = row.top_positive || '课堂参与'
  const reminder = row.top_negative || ''

  if (positives === 0 && negatives === 0) {
    return `${row.name}同学本周暂无明显积分记录。建议下周多观察孩子在课堂参与、习惯养成和同伴合作方面的表现，及时捕捉闪光点。`
  }

  const good = `${row.name}同学本周在「${highlight}」方面有积极表现，能看到孩子愿意参与班级共同成长。`
  const remind = reminder
    ? `同时也建议继续关注「${reminder}」，家校可以一起用提醒和鼓励帮助孩子稳定好习惯。`
    : '整体表现比较稳定，可以继续保持。'
  return `${good}${remind}本周记录：正向 ${positives} 次，提醒 ${negatives} 次。`
}

export default function HomeSummaryManager() {
  const [rows, setRows] = useState<SummaryRow[]>([])
  const [selectedId, setSelectedId] = useState<number | 'all'>('all')

  const load = async () => {
    const data = await window.electronAPI.db.all(`
      SELECT s.*,
        COALESCE(pos.cnt, 0) as positive_count,
        COALESCE(neg.cnt, 0) as negative_count,
        COALESCE((
          SELECT behavior_name FROM scoring_logs
          WHERE student_id = s.id AND points > 0 AND date(created_at) >= date('now', '-7 days', 'localtime')
          GROUP BY behavior_name ORDER BY COUNT(*) DESC LIMIT 1
        ), '') as top_positive,
        COALESCE((
          SELECT behavior_name FROM scoring_logs
          WHERE student_id = s.id AND points < 0 AND date(created_at) >= date('now', '-7 days', 'localtime')
          GROUP BY behavior_name ORDER BY COUNT(*) DESC LIMIT 1
        ), '') as top_negative
      FROM students s
      LEFT JOIN (
        SELECT student_id, COUNT(*) as cnt FROM scoring_logs
        WHERE points > 0 AND date(created_at) >= date('now', '-7 days', 'localtime')
        GROUP BY student_id
      ) pos ON pos.student_id = s.id
      LEFT JOIN (
        SELECT student_id, COUNT(*) as cnt FROM scoring_logs
        WHERE points < 0 AND date(created_at) >= date('now', '-7 days', 'localtime')
        GROUP BY student_id
      ) neg ON neg.student_id = s.id
      WHERE s.is_active = 1
      ORDER BY s.student_id
    `) as SummaryRow[]
    setRows(data)
  }

  useEffect(() => {
    load()
  }, [])

  const visible = selectedId === 'all' ? rows : rows.filter(row => row.id === selectedId)
  const combined = visible.map(buildSummary).join('\n\n')

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">家校沟通摘要</h2>
        <p className="mt-1 text-sm text-pet-ink/55">自动生成温和措辞的周表现摘要，强调具体行为和改进方向。</p>
      </div>

      <section className="workspace-panel p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm font-bold text-pet-ink"
          >
            <option value="all">全班汇总</option>
            {rows.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
          <button
            onClick={() => navigator.clipboard?.writeText(combined)}
            className="touch-btn bg-pet-ink px-4 py-2 text-sm font-bold text-white"
          >
            复制摘要
          </button>
        </div>
        <textarea
          readOnly
          value={combined}
          className="h-[420px] w-full resize-none rounded-[8px] border border-pet-line bg-white px-4 py-3 text-sm leading-relaxed text-pet-ink"
        />
      </section>
    </div>
  )
}
