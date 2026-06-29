import { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { usePetStore } from '../stores/petStore'

interface CountRow {
  count: number
}

interface TopStudentRow {
  name: string
  points: number
}

interface TopGroupRow {
  group_name: string
  points: number
}

type CeremonyVariant = 'applause' | 'fireworks' | 'star-rain' | 'drumroll'
type CeremonyVariantWithConfetti = CeremonyVariant | 'confetti'

interface BehaviorRow {
  behavior_name: string
  count?: number
  cnt?: number
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function variantToSound(variant: CeremonyVariantWithConfetti) {
  if (variant === 'confetti') return 'ceremony_confetti'
  if (variant === 'fireworks') return 'ceremony_fireworks'
  if (variant === 'star-rain') return 'ceremony_star_rain'
  if (variant === 'drumroll') return 'ceremony_drumroll'
  return 'ceremony_applause'
}

export default function StudentMotivationBar() {
  const settings = useSettingsStore(s => s.settings)
  const loadSettings = useSettingsStore(s => s.loadSettings)
  const setSetting = useSettingsStore(s => s.setSetting)
  const status = usePetStore(s => s.status)
  const [positiveCount, setPositiveCount] = useState(0)
  const [topStudent, setTopStudent] = useState<TopStudentRow | null>(null)
  const [topGroup, setTopGroup] = useState<TopGroupRow | null>(null)
  const [recentBehavior, setRecentBehavior] = useState('')
  const [behaviorHighlights, setBehaviorHighlights] = useState<BehaviorRow[]>([])

  const challengeTitle = settings['challenge_title'] || '今日全班挑战'
  const challengeTarget = Math.max(1, Number(settings['challenge_target'] || 10))
  const challengeUnit = settings['challenge_unit'] || '次闪光行为'
  const challengeBehavior = settings['challenge_behavior'] || ''
  const autoCeremony = (settings['challenge_auto_ceremony'] || 'true') === 'true'
  const ceremonyVariant = (settings['challenge_ceremony_variant'] as CeremonyVariantWithConfetti) || 'confetti'

  const load = async () => {
    await loadSettings()
    const behavior = useSettingsStore.getState().settings['challenge_behavior'] || ''
    const countSql = `
      SELECT COUNT(*) as count
      FROM scoring_logs
      WHERE points > 0
        AND date(created_at) = date('now', 'localtime')
        ${behavior ? 'AND behavior_name = ?' : ''}
    `
    const [countRow] = await window.electronAPI.db.all(`
      ${countSql}
    `, behavior ? [behavior] : []) as CountRow[]
    const [studentRow] = await window.electronAPI.db.all(`
      SELECT s.name, SUM(l.points) as points
      FROM scoring_logs l
      JOIN students s ON s.id = l.student_id
      WHERE l.points > 0 AND date(l.created_at) = date('now', 'localtime')
      GROUP BY s.id
      ORDER BY points DESC, MAX(l.created_at) DESC
      LIMIT 1
    `) as TopStudentRow[]
    const [groupRow] = await window.electronAPI.db.all(`
      SELECT COALESCE(NULLIF(s.group_name, ''), '未分组') as group_name, SUM(l.points) as points
      FROM scoring_logs l
      JOIN students s ON s.id = l.student_id
      WHERE l.points > 0 AND date(l.created_at) = date('now', 'localtime')
      GROUP BY COALESCE(NULLIF(s.group_name, ''), '未分组')
      ORDER BY points DESC
      LIMIT 1
    `) as TopGroupRow[]
    const [behaviorRow] = await window.electronAPI.db.all(`
      SELECT behavior_name, COUNT(*) as count
      FROM scoring_logs
      WHERE points > 0 AND date(created_at) = date('now', 'localtime')
      GROUP BY behavior_name
      ORDER BY COUNT(*) DESC, MAX(created_at) DESC
      LIMIT 1
    `) as BehaviorRow[]
    const behaviorRows = await window.electronAPI.db.all(`
      SELECT behavior_name, COUNT(*) as count
      FROM scoring_logs
      WHERE points > 0 AND date(created_at) = date('now', 'localtime')
      GROUP BY behavior_name
      ORDER BY COUNT(*) DESC, MAX(created_at) DESC
      LIMIT 4
    `) as BehaviorRow[]

    const cleanBehaviorRows = (behaviorRows || []).filter(row => row.behavior_name)

    setPositiveCount(Number(countRow?.count || 0))
    setTopStudent(studentRow || null)
    setTopGroup(groupRow || null)
    setRecentBehavior(behaviorRow?.behavior_name || cleanBehaviorRows[0]?.behavior_name || '')
    setBehaviorHighlights(cleanBehaviorRows)
  }

  useEffect(() => {
    load()
    const handler = () => { void load() }
    window.addEventListener('class-data-refresh', handler)
    const timer = window.setInterval(load, 8000)
    return () => {
      window.removeEventListener('class-data-refresh', handler)
      clearInterval(timer)
    }
  }, [])

  const progress = Math.min(100, Math.round((positiveCount / challengeTarget) * 100))
  const remaining = Math.max(0, challengeTarget - positiveCount)
  const signature = `${todayKey()}:${challengeTitle}:${challengeTarget}:${challengeBehavior || 'all'}`
  const completed = positiveCount >= challengeTarget
  const behaviorSummary = behaviorHighlights.length > 0
    ? behaviorHighlights
        .map(row => `${row.behavior_name}${Number(row.count ?? row.cnt ?? 0) ? ` ${Number(row.count ?? row.cnt)}次` : ''}`)
        .join('、')
    : (challengeBehavior || recentBehavior || '认真、友爱、坚持')

  const playChallengeCeremony = async (markPlayed = false) => {
    window.dispatchEvent(new CustomEvent('play-ceremony', {
      detail: {
        type: 'challenge',
        variant: ceremonyVariant,
        soundEffect: variantToSound(ceremonyVariant),
        title: '全班挑战完成',
        subtitle: `全班一起点亮「${challengeTitle}」：${positiveCount}/${challengeTarget} ${challengeUnit}`,
      },
    }))
    window.dispatchEvent(new CustomEvent('pet-encouragement', {
      detail: {
        scenario: 'classChallenge',
        challengeTitle,
        challengeTarget,
        challengeUnit,
        positiveCount,
        behaviorSummary,
        topGroupName: topGroup?.group_name || '',
        petStage: status?.stage || 'child',
      },
    }))
    if (markPlayed) {
      await setSetting('challenge_celebrated_signature', signature)
    }
  }

  useEffect(() => {
    if (!completed || !autoCeremony) return
    if (settings['challenge_celebrated_signature'] === signature) return
    void playChallengeCeremony(true)
  }, [completed, autoCeremony, signature, settings['challenge_celebrated_signature']])

  return (
    <section className="mx-3 mt-3 grid shrink-0 gap-2 lg:grid-cols-[1.2fr_0.9fr_0.9fr]">
      <div className="rounded-[8px] border border-pet-line/80 bg-white/82 px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.16em] text-pet-sage">CLASS QUEST</div>
            <div className="mt-0.5 text-sm font-black text-pet-ink">
              {challengeTitle}：集满 {challengeTarget} {challengeUnit}
            </div>
          </div>
          <div className="text-right text-sm font-black text-pet-coral">
            {positiveCount}/{challengeTarget}
          </div>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-pet-line/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pet-mint via-pet-butter to-pet-coral transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-pet-ink/48">
            {remaining > 0
              ? `还差 ${remaining} ${challengeUnit}${challengeBehavior ? `（${challengeBehavior}）` : ''}，全班就能点亮挑战。`
              : autoCeremony ? '挑战已点亮，仪式会自动播放。' : '挑战已点亮，可以手动播放仪式。'}
          </p>
          {completed && (
            <button
              onClick={() => playChallengeCeremony(false)}
              className="min-h-[30px] rounded-full bg-pet-ink px-3 text-xs font-black text-white active:scale-95"
            >
              播放仪式
            </button>
          )}
        </div>
      </div>

      <div className="rounded-[8px] border border-pet-line/80 bg-pet-paper/88 px-4 py-3 shadow-card">
        <div className="text-xs font-black uppercase tracking-[0.16em] text-pet-sage">SPOTLIGHT</div>
        <div className="mt-1 truncate text-sm font-black text-pet-ink">
          {topStudent ? `今日闪光：${topStudent.name}` : '今日闪光：等待第一位同学'}
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-pet-ink/48">
          {recentBehavior ? `高频好习惯：${recentBehavior}` : '每一次认真都会被看见。'}
        </p>
      </div>

      <div className="rounded-[8px] border border-pet-line/80 bg-white/82 px-4 py-3 shadow-card">
        <div className="text-xs font-black uppercase tracking-[0.16em] text-pet-sage">TEAM ENERGY</div>
        <div className="mt-1 truncate text-sm font-black text-pet-ink">
          {topGroup ? `小组能量：${topGroup.group_name}` : '小组能量：一起开始'}
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-pet-ink/48">
          {topGroup ? `今日贡献 ${topGroup.points} 点，不是竞争，是一起把班级变好。` : '设置小组后，这里会显示今天的小组亮点。'}
        </p>
      </div>
    </section>
  )
}
