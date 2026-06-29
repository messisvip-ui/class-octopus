import { useEffect, useState } from 'react'
import { getAiResponse } from '../lib/aiService'

interface Diary {
  id: number
  date: string
  content: string
  created_at: string
}

export default function DiaryManager() {
  const [diaries, setDiaries] = useState<Diary[]>([])
  const [selectedDiary, setSelectedDiary] = useState<Diary | null>(null)
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [autoTime, setAutoTime] = useState('17:00')
  const [diaryTone, setDiaryTone] = useState('')

  useEffect(() => {
    loadDiaries()
    loadAutoTime()
    loadDiaryTone()
  }, [])

  const loadDiaryTone = async () => {
    try {
      const row = await window.electronAPI.db.get(
        "SELECT value FROM settings WHERE key = 'diary_tone'"
      ) as { value: string } | undefined
      if (row) setDiaryTone(row.value)
    } catch { /* ignore */ }
  }

  const saveDiaryTone = async (tone: string) => {
    setDiaryTone(tone)
    await window.electronAPI.db.run(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('diary_tone', ?)",
      [tone]
    )
  }

  const loadDiaries = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM diaries ORDER BY date DESC LIMIT 30'
    ) as Diary[]
    setDiaries(data)
    // Auto-select latest diary if none selected
    if (data.length > 0 && !selectedDiary) {
      setSelectedDiary(data[0])
    }
  }

  const loadAutoTime = async () => {
    try {
      const row = await window.electronAPI.db.get(
        "SELECT value FROM settings WHERE key = 'diary_auto_time'"
      ) as { value: string } | undefined
      if (row) setAutoTime(row.value)
    } catch { /* ignore */ }
  }

  const saveAutoTime = async (time: string) => {
    setAutoTime(time)
    await window.electronAPI.db.run(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('diary_auto_time', ?)",
      [time]
    )
  }

  const generateDiary = async () => {
    setGenerating(true)
    setMessage('🤖 AI 正在撰写今日日记...')
    try {
      // Gather today's data
      const today = new Date().toISOString().slice(0, 10)

      // === LEADERBOARD DATA (all-time, not just today) ===
      // Top contributors by positive count
      const topContributors = await window.electronAPI.db.all(`
        SELECT s.name, COUNT(sl.id) as positive_count, SUM(sl.points) as total_positive_points
        FROM students s
        JOIN scoring_logs sl ON sl.student_id = s.id AND sl.points > 0
        WHERE s.is_active = 1
        GROUP BY s.id
        ORDER BY positive_count DESC
        LIMIT 5
      `) as Array<{ name: string; positive_count: number; total_positive_points: number }>

      // Top by total points (all time)
      const topByPoints = await window.electronAPI.db.all(`
        SELECT name, total_points FROM students WHERE is_active = 1
        ORDER BY total_points DESC LIMIT 5
      `) as Array<{ name: string; total_points: number }>

      // Students with most negative behaviors (all time)
      const needImprovement = await window.electronAPI.db.all(`
        SELECT s.name, COUNT(sl.id) as negative_count
        FROM students s
        JOIN scoring_logs sl ON sl.student_id = s.id AND sl.points < 0
        WHERE s.is_active = 1
        GROUP BY s.id
        ORDER BY negative_count DESC
        LIMIT 3
      `) as Array<{ name: string; negative_count: number }>

      // === TODAY'S DATA ===
      const todayPositive = await window.electronAPI.db.all(`
        SELECT s.name, sl.behavior_name, sl.points
        FROM scoring_logs sl JOIN students s ON s.id = sl.student_id
        WHERE date(sl.created_at) = date('now','localtime') AND sl.points > 0
        ORDER BY sl.created_at DESC
      `) as Array<{ name: string; behavior_name: string; points: number }>

      const todayNegative = await window.electronAPI.db.all(`
        SELECT s.name, sl.behavior_name, ABS(sl.points) as points
        FROM scoring_logs sl JOIN students s ON s.id = sl.student_id
        WHERE date(sl.created_at) = date('now','localtime') AND sl.points < 0
      `) as Array<{ name: string; behavior_name: string; points: number }>

      // Today's task completions
      const todayTasks = await window.electronAPI.db.all(`
        SELECT s.name, t.title FROM task_completions tc
        JOIN students s ON s.id = tc.student_id
        JOIN tasks t ON t.id = tc.task_id
        WHERE date(tc.completed_at) = date('now','localtime')
        ORDER BY tc.completed_at DESC
      `) as Array<{ name: string; title: string }>

      // Pending tasks per student
      const pendingTasks = await window.electronAPI.db.all(`
        SELECT s.name,
          (SELECT COUNT(*) FROM tasks WHERE is_active = 1) - COALESCE(
            (SELECT COUNT(*) FROM task_completions tc
             WHERE tc.student_id = s.id AND tc.task_id IN (SELECT id FROM tasks WHERE is_active = 1)), 0
          ) as pending
        FROM students s WHERE s.is_active = 1
          AND (SELECT COUNT(*) FROM tasks WHERE is_active = 1) - COALESCE(
            (SELECT COUNT(*) FROM task_completions tc
             WHERE tc.student_id = s.id AND tc.task_id IN (SELECT id FROM tasks WHERE is_active = 1)), 0
          ) > 0
        ORDER BY pending DESC
      `) as Array<{ name: string; pending: number }>

      const petRow = await window.electronAPI.db.get("SELECT name FROM pet_status WHERE id = 1") as { name: string } | undefined
      const petName2 = petRow?.name || '小神兽'
      const tone = diaryTone || '你是一只深受小学生喜爱的班级宠物，语气超级可爱、温暖、充满正能量。'

      // Build rich prompt with leaderboard data
      const prompt = `角色设定：${tone}

请以班级宠物的口吻写一篇今日班级日记（${today}），200-350字。

【🏆 贡献榜 TOP5（累计正向行为最多）】
${topContributors.length > 0 ? topContributors.map((c, i) => `第${i + 1}名：${c.name} — 共${c.positive_count}次正向行为，累计+${c.total_positive_points}分`).join('\n') : '暂无数据'}

【📊 积分榜 TOP5（累计总分最高）】
${topByPoints.length > 0 ? topByPoints.map((s, i) => `第${i + 1}名：${s.name} — 总积分${s.total_points > 0 ? '+' : ''}${s.total_points}`).join('\n') : '暂无数据'}

【⚠️ 需要改进的同学（累计提醒次数最多）】
${needImprovement.length > 0 ? needImprovement.map((n, i) => `${n.name}：累计被提醒${n.negative_count}次（不点名批评，请温柔鼓励）`).join('\n') : '暂无数据'}

【📋 今日任务完成情况】
${todayTasks.length > 0 ? todayTasks.map(t => `✅ ${t.name} 完成了「${t.title}」`).join('\n') : '今日暂无完成任务'}

【⏳ 未完成任务的同学】
${pendingTasks.length > 0 ? pendingTasks.map(p => `❗ ${p.name} 还有 ${p.pending} 项任务未完成`).join('\n') : '全部完成！'}

【🌞 今日新增正向行为】
${todayPositive.length > 0 ? todayPositive.map(p => `${p.name}：${p.behavior_name} +${p.points}分`).join('\n') : '今日暂无'}

【🌧 今日提醒事项】
${todayNegative.length > 0 ? todayNegative.map(n => `${n.name}：${n.behavior_name}`).join('\n') : '今日暂无'}

写作要求：
1. 以"亲爱的同学们"开头
2. 先概括今日整体表现
3. 用排行榜数据点名表扬贡献榜和积分榜前列的同学（必须提到具体名字和排名！）
4. 温柔鼓励需要改进的同学（提名字但不批评，给建议）
5. 点名提醒未完成任务的同学加油
6. 结尾署名"—— 爱你们的${petName2}"`

      const diaryContent = await getAiResponse('diary', { prompt })

      // Save to database
      await window.electronAPI.db.run(
        'INSERT OR REPLACE INTO diaries (date, content) VALUES (?, ?)',
        [today, diaryContent]
      )

      // Reload and auto-select the new diary
      const updated = await window.electronAPI.db.all(
        'SELECT * FROM diaries ORDER BY date DESC'
      )
      setDiaries(updated as Diary[])
      // Auto-open the newly generated diary
      if (updated.length > 0) {
        setSelectedDiary(updated[0] as Diary)
      }

      setMessage('✅ 今日日记已生成！')
    } catch (e) {
      setMessage(`❌ 生成失败: ${e}`)
    }
    setGenerating(false)
    setTimeout(() => setMessage(null), 3000)
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h2 className="text-base font-bold text-pet-chocolate">📖 AI 班级日记</h2>

      {message && (
        <div className="p-3 bg-pet-mint/30 rounded-xl text-sm text-pet-chocolate animate-fade-in-up">
          {message}
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-2xl p-4 border border-pet-peach/20 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-pet-chocolate">⏰ 每日自动生成时间：</span>
          <input
            type="time"
            value={autoTime}
            onChange={e => saveAutoTime(e.target.value)}
            className="px-3 py-1.5 bg-pet-cream rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate"
          />
          <span className="text-xs text-pet-chocolate/40">（设置后每天此时自动生成昨日日记）</span>
        </div>

        <div>
          <label className="block text-xs text-pet-chocolate/60 mb-1">
            ✏️ 日记口吻设定（根据年级自定义，如："你是一位沉稳又不失幽默的中学班主任的化身，语气成熟但不失活力，把同学们当朋友一样交流"）
          </label>
          <textarea
            value={diaryTone}
            onChange={e => saveDiaryTone(e.target.value)}
            placeholder="你是一只深受小学生喜爱的班级宠物，语气超级可爱、温暖、充满正能量…"
            className="w-full h-20 px-3 py-2 bg-pet-cream rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate resize-none"
          />
        </div>

        <button
          onClick={generateDiary}
          disabled={generating}
          className="touch-btn bg-pet-lavender text-pet-chocolate px-5 py-2.5 rounded-full font-medium text-sm disabled:opacity-50"
        >
          {generating ? '🤖 生成中...' : '✨ 立即生成今日日记'}
        </button>
      </div>

      {/* Diary viewer */}
      {selectedDiary ? (
        <div className="bg-white rounded-2xl p-5 border border-pet-peach/20 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-pet-chocolate">
              📅 {selectedDiary.date}
            </h3>
            <button
              onClick={() => setSelectedDiary(null)}
              className="text-xs touch-btn px-3 py-1 rounded-full bg-pet-cream"
            >
              ← 返回列表
            </button>
          </div>
          <div className="prose prose-sm max-w-none">
            {selectedDiary.content.split('\n').map((line, i) => (
              <p key={i} className="text-sm text-pet-chocolate leading-relaxed mb-1">{line || '\u00A0'}</p>
            ))}
          </div>
        </div>
      ) : (
        <>
          <h3 className="text-sm font-bold text-pet-chocolate">📚 往期日记</h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto touch-scroll">
            {diaries.map(diary => (
              <button
                key={diary.id}
                onClick={() => setSelectedDiary(diary)}
                className="w-full text-left bg-white rounded-xl p-3 border border-pet-peach/20 hover:bg-pet-peach/5 active:scale-[0.98] transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-pet-chocolate">📅 {diary.date}</span>
                  <span className="text-[10px] text-pet-chocolate/40">
                    {diary.created_at?.slice(11, 16) || ''}
                  </span>
                </div>
                <p className="text-xs text-pet-chocolate/60 mt-1 line-clamp-2">
                  {diary.content.slice(0, 80)}...
                </p>
              </button>
            ))}
            {diaries.length === 0 && (
              <div className="text-center py-8 text-pet-chocolate/30 text-sm">
                📖 还没有日记，点击上方按钮生成第一篇吧！
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
