import { useEffect, useMemo, useState } from 'react'
import { usePetStore } from '../stores/petStore'
import { useStudentStore } from '../stores/studentStore'
import { useSettingsStore } from '../stores/settingsStore'
import type { Student } from '../types'

type CeremonyType = 'level-up' | 'reward' | 'monthly-star' | 'birthday' | 'challenge'
type CeremonyVariant = 'applause' | 'fireworks' | 'star-rain' | 'drumroll' | 'confetti'

function variantToSound(variant: CeremonyVariant) {
  if (variant === 'confetti') return 'ceremony_confetti'
  if (variant === 'fireworks') return 'ceremony_fireworks'
  if (variant === 'star-rain') return 'ceremony_star_rain'
  if (variant === 'drumroll') return 'ceremony_drumroll'
  return 'ceremony_applause'
}

function playCeremony(type: CeremonyType, title: string, subtitle: string, names?: string[], variant: CeremonyVariant = 'applause') {
  window.dispatchEvent(new CustomEvent('play-ceremony', {
    detail: { type, title, subtitle, names, variant, soundEffect: variantToSound(variant) },
  }))
}

export default function RitualManager() {
  const status = usePetStore(s => s.status)
  const loadPetStatus = usePetStore(s => s.loadPetStatus)
  const behaviorCards = usePetStore(s => s.behaviorCards)
  const loadBehaviorCards = usePetStore(s => s.loadBehaviorCards)
  const students = useStudentStore(s => s.students)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const settings = useSettingsStore(s => s.settings)
  const setSetting = useSettingsStore(s => s.setSetting)
  const loadSettings = useSettingsStore(s => s.loadSettings)
  const [message, setMessage] = useState('')
  const [challengeTitle, setChallengeTitle] = useState('今日全班挑战')
  const [challengeTarget, setChallengeTarget] = useState(10)
  const [challengeUnit, setChallengeUnit] = useState('次闪光行为')
  const [challengeBehavior, setChallengeBehavior] = useState('')
  const [challengeAuto, setChallengeAuto] = useState(true)
  const [challengeVariant, setChallengeVariant] = useState<CeremonyVariant>('confetti')

  useEffect(() => {
    loadPetStatus()
    loadStudents()
    loadBehaviorCards()
    loadSettings()
  }, [loadPetStatus, loadStudents, loadBehaviorCards, loadSettings])

  useEffect(() => {
    setChallengeTitle(settings['challenge_title'] || '今日全班挑战')
    setChallengeTarget(Math.max(1, Number(settings['challenge_target'] || 10)))
    setChallengeUnit(settings['challenge_unit'] || '次闪光行为')
    setChallengeBehavior(settings['challenge_behavior'] || '')
    setChallengeAuto((settings['challenge_auto_ceremony'] || 'true') === 'true')
    setChallengeVariant((settings['challenge_ceremony_variant'] as CeremonyVariant) || 'confetti')
  }, [settings])

  const topStudents = useMemo(
    () => [...students].sort((a, b) => b.total_points - a.total_points).slice(0, 5),
    [students]
  )

  const birthdayStudents = useMemo(() => {
    const today = new Date()
    const mmdd = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    return students.filter(s => s.birthday?.slice(5) === mmdd)
  }, [students])

  const show = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage(''), 2400)
  }

  const playLevel = () => {
    playCeremony(
      'level-up',
      `班宠升到 Lv.${status?.level ?? 1}`,
      '全班一起把班宠养得更棒了，今天的努力有被认真记录。',
    )
    show('已播放升级仪式')
  }

  const playReward = () => {
    playCeremony(
      'reward',
      '全班奖励兑换',
      '承诺被兑现，是班级共同努力的高光时刻。',
    )
    show('已播放奖励兑换仪式')
  }

  const playMonthlyStar = () => {
    const names = topStudents.map(s => s.name)
    playCeremony(
      'monthly-star',
      '月度之星',
      '谢谢这些同学持续给班级带来好习惯和好能量。',
      names,
    )
    show('已播放月度之星仪式')
  }

  const playBirthday = () => {
    const names = birthdayStudents.length > 0
      ? birthdayStudents.map(s => s.name)
      : topStudents.slice(0, 1).map(s => s.name)
    playCeremony(
      'birthday',
      '生日祝福',
      names.length > 0 ? '愿今天的笑容、掌声和好运都送给你。' : '愿每一位同学都在班级里被看见、被祝福。',
      names,
    )
    show('已播放生日仪式')
  }

  const playChallenge = (variant: CeremonyVariant = challengeVariant) => {
    playCeremony(
      'challenge',
      '全班挑战完成',
      `全班一起点亮「${challengeTitle}」：${challengeTarget} ${challengeUnit}`,
      undefined,
      variant,
    )
    show('已播放挑战仪式')
  }

  const saveChallenge = async () => {
    await setSetting('challenge_title', challengeTitle.trim() || '今日全班挑战')
    await setSetting('challenge_target', String(Math.max(1, challengeTarget)))
    await setSetting('challenge_unit', challengeUnit.trim() || '次闪光行为')
    await setSetting('challenge_behavior', challengeBehavior)
    await setSetting('challenge_auto_ceremony', String(challengeAuto))
    await setSetting('challenge_ceremony_variant', challengeVariant)
    await setSetting('challenge_celebrated_signature', '')
    window.dispatchEvent(new CustomEvent('class-data-refresh', { detail: { reason: 'challenge-settings' } }))
    show('挑战设置已保存')
  }

  const positiveBehaviors = behaviorCards.filter(card => card.points > 0)

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">班级仪式感场景</h2>
        <p className="mt-1 text-sm text-pet-ink/55">在一体机上播放全屏仪式，用于升级、奖励、生日和月度表彰。</p>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink">
          {message}
        </div>
      )}

      <section className="workspace-panel p-4">
        <div className="mb-4">
          <h3 className="text-base font-bold text-pet-ink">今日全班挑战设置</h3>
          <p className="mt-1 text-sm text-pet-ink/55">挑战内容、统计行为和完成仪式都可以按班级节奏调整。</p>
        </div>
        <div className="grid gap-3 lg:grid-cols-[1fr_120px_160px]">
          <input
            value={challengeTitle}
            onChange={e => setChallengeTitle(e.target.value)}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
            placeholder="今日全班挑战"
          />
          <input
            type="number"
            min={1}
            value={challengeTarget}
            onChange={e => setChallengeTarget(Math.max(1, Number(e.target.value) || 1))}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          />
          <input
            value={challengeUnit}
            onChange={e => setChallengeUnit(e.target.value)}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
            placeholder="次闪光行为"
          />
          <select
            value={challengeBehavior}
            onChange={e => setChallengeBehavior(e.target.value)}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm font-bold text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          >
            <option value="">统计所有正向行为</option>
            {positiveBehaviors.map(card => <option key={card.id} value={card.name}>{card.name}</option>)}
          </select>
          <select
            value={challengeVariant}
            onChange={e => setChallengeVariant(e.target.value as CeremonyVariant)}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm font-bold text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          >
            <option value="confetti">礼花彩带</option>
            <option value="applause">掌声仪式</option>
            <option value="fireworks">烟花仪式</option>
            <option value="star-rain">星雨仪式</option>
            <option value="drumroll">鼓点揭晓</option>
          </select>
          <button
            onClick={() => setChallengeAuto(!challengeAuto)}
            className={`touch-btn px-4 py-2 text-sm font-bold ${challengeAuto ? 'bg-pet-mint text-pet-ink' : 'bg-pet-line text-pet-ink/55'}`}
          >
            {challengeAuto ? '自动播放' : '手动播放'}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={saveChallenge} className="touch-btn bg-pet-ink px-5 py-2.5 text-sm font-bold text-white">保存挑战</button>
          <button onClick={() => playChallenge('confetti')} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">预览彩带</button>
          <button onClick={() => playChallenge('applause')} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">预览掌声</button>
          <button onClick={() => playChallenge('fireworks')} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">预览烟花</button>
          <button onClick={() => playChallenge('star-rain')} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">预览星雨</button>
          <button onClick={() => playChallenge('drumroll')} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">预览鼓点</button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <RitualCard
          icon="✨"
          title="升级仪式"
          description={`当前班宠 Lv.${status?.level ?? 1}，适合在升级或阶段进化后播放。`}
          button="播放升级"
          onClick={playLevel}
        />
        <RitualCard
          icon="🏅"
          title="奖励兑换仪式"
          description="全班奖励发放时播放，让承诺兑现更有仪式感。"
          button="播放兑换"
          onClick={playReward}
        />
        <RitualCard
          icon="⭐"
          title="月度之星"
          description={topStudents.length > 0 ? `将展示：${topStudents.map((s: Student) => s.name).join('、')}` : '导入学生和记录后会自动展示积分靠前的同学。'}
          button="播放表彰"
          onClick={playMonthlyStar}
        />
        <RitualCard
          icon="🎂"
          title="生日仪式"
          description={birthdayStudents.length > 0 ? `今日生日：${birthdayStudents.map(s => s.name).join('、')}` : '今天没有生日同学，可作为预演或临时祝福使用。'}
          button="播放生日"
          onClick={playBirthday}
        />
      </section>
    </div>
  )
}

function RitualCard({
  icon,
  title,
  description,
  button,
  onClick,
}: {
  icon: string
  title: string
  description: string
  button: string
  onClick: () => void
}) {
  return (
    <div className="workspace-panel p-4">
      <div className="flex items-start gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[8px] bg-white text-4xl shadow-card">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-black text-pet-ink">{title}</h3>
          <p className="mt-1 min-h-[48px] text-sm leading-relaxed text-pet-ink/58">{description}</p>
        </div>
      </div>
      <button onClick={onClick} className="touch-btn mt-4 w-full bg-pet-ink px-5 py-2.5 text-sm font-bold text-white">
        {button}
      </button>
    </div>
  )
}
