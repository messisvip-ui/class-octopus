import { usePetStore } from '../stores/petStore'
import { useStudentStore } from '../stores/studentStore'
import { useEffect, useMemo, useState, useRef } from 'react'
import LocalMedia from './LocalMedia'
import { getAiResponse } from '../lib/aiService'
import { playEffect } from '../lib/soundEngine'
import petEgg from '../assets/pet-egg.png'
import petChild from '../assets/pet-child.png'
import petAdult from '../assets/pet-adult.png'
import type { PetStage, PetState } from '../types'

const PET_EMOJI: Record<PetStage, Record<PetState, string>> = {
  egg: { normal: '🥚', happy: '🥚', sick: '🥚', evolving: '✨' },
  child: { normal: '🐣', happy: '🐣', sick: '🐣', evolving: '✨' },
  adult: { normal: '🐱', happy: '🐱', sick: '🐱', evolving: '✨' },
}

const DEFAULT_PET_ART: Record<PetStage, string> = {
  egg: petEgg,
  child: petChild,
  adult: petAdult,
}

const STATE_LABELS: Record<PetState, string> = {
  normal: '状态良好',
  happy: '开心闪光',
  sick: '需要照顾',
  evolving: '正在进化',
}

const STAGE_LABELS: Record<PetStage, string> = {
  egg: '蛋阶段',
  child: '幼年期',
  adult: '成长期',
}

const STAGE_CAPTIONS: Record<PetStage, string> = {
  egg: 'Lv.1-5',
  child: 'Lv.6-15',
  adult: 'Lv.16+',
}

interface EncouragementBubble {
  visible: boolean
  message: string
  loading: boolean
}

export default function PetDisplay() {
  const status = usePetStore(s => s.status)
  const currentState = usePetStore(s => s.currentState)
  const rewards = usePetStore(s => s.rewards)
  const loadRewards = usePetStore(s => s.loadRewards)
  const students = useStudentStore(s => s.students)
  const [assetPath, setAssetPath] = useState<string | null>(null)
  const [assetType, setAssetType] = useState('emoji')
  const [scale, setScale] = useState(1.6)
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'pet'; text: string }>>([])
  const [autoBubble, setAutoBubble] = useState('今天也要一起成长呀')
  const [showAutoBubble, setShowAutoBubble] = useState(false)
  const [encouragementBubble, setEncouragementBubble] = useState<EncouragementBubble>({
    visible: false,
    message: '',
    loading: false,
  })
  const [rewardMessage, setRewardMessage] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const autoTimerRef = useRef<number | null>(null)
  const encouragementRequestRef = useRef(0)

  useEffect(() => {
    window.electronAPI?.db.get("SELECT value FROM settings WHERE key = 'pet_scale'").then((row: unknown) => {
      const r = row as { value: string } | undefined
      if (r?.value) setScale(parseFloat(r.value) || 1.6)
    }).catch(() => {})
  }, [])

  const handleScaleChange = (newScale: number) => {
    setScale(newScale)
    void window.electronAPI?.db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('pet_scale', ?)", [String(newScale)])
  }

  useEffect(() => {
    if (!status) return
    window.electronAPI.files.getAssetPath(status.stage, currentState).then(result => {
      if (result.type !== 'emoji' && result.value) {
        setAssetType(result.type)
        setAssetPath(result.value)
      } else {
        setAssetType('emoji')
        setAssetPath(null)
      }
    }).catch(() => {
      setAssetType('emoji')
      setAssetPath(null)
    })
  }, [status?.stage, currentState])

  useEffect(() => {
    const autoInteract = async () => {
      if (students.length === 0) return
      const randomStudent = students[Math.floor(Math.random() * students.length)]
      const actions = [
        `给${randomStudent.name}同学存了一颗勇气星`,
        `${randomStudent.name}同学的认真值正在发光`,
        `今天也在悄悄守护全班`,
        `${randomStudent.name}同学，你的努力被看见啦`,
        `全班能量正在稳稳上升`,
      ]
      const msg = actions[Math.floor(Math.random() * actions.length)]
      setAutoBubble(msg)
      setShowAutoBubble(true)
      setTimeout(() => setShowAutoBubble(false), 5000)
      autoTimerRef.current = window.setTimeout(autoInteract, 24000 + Math.random() * 22000)
    }
    autoTimerRef.current = window.setTimeout(autoInteract, 16000)
    return () => { if (autoTimerRef.current) clearTimeout(autoTimerRef.current) }
  }, [students])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = ((event as CustomEvent<Record<string, unknown>>).detail || {}) as Record<string, unknown>
      const requestId = encouragementRequestRef.current + 1
      encouragementRequestRef.current = requestId
      setShowAutoBubble(false)
      setEncouragementBubble({
        visible: true,
        loading: true,
        message: '我正在把全班的高光整理成一句鼓励...',
      })
      void getAiResponse('classChallenge', {
        ...detail,
        petName: status?.name || '班宠',
        petStage: detail.petStage || status?.stage || 'child',
      }).then(message => {
        if (encouragementRequestRef.current !== requestId) return
        setEncouragementBubble({
          visible: true,
          loading: false,
          message,
        })
      }).catch(() => {
        if (encouragementRequestRef.current !== requestId) return
        setEncouragementBubble({
          visible: true,
          loading: false,
          message: '全班今天把挑战点亮啦！认真、友爱和坚持都被我看见了。来，和我击个掌，我们继续一起变强！',
        })
      })
    }
    window.addEventListener('pet-encouragement', handler)
    return () => window.removeEventListener('pet-encouragement', handler)
  }, [status?.name, status?.stage])

  const sendChat = async () => {
    if (!chatInput.trim()) return
    const userMsg = chatInput.trim()
    setChatInput('')
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }])
    const reply = await getAiResponse('chat_test', {
      prompt: `同学说："${userMsg}"。请用可爱、温暖的口吻简短回复（20字以内）。`,
    })
    setChatHistory(prev => [...prev, { role: 'pet', text: reply }])
  }

  const handlePetClick = () => {
    playEffect('click')
    const msgs = ['收到一个摸摸', '能量满满', '今天也超喜欢大家', '嘿嘿，继续加油', '星星亮起来啦']
    setAutoBubble(msgs[Math.floor(Math.random() * msgs.length)])
    setShowAutoBubble(true)
    setTimeout(() => setShowAutoBubble(false), 3000)
  }

  const highFiveEncouragement = () => {
    playEffect('click')
    setEncouragementBubble({ visible: false, loading: false, message: '' })
  }

  const availableReward = rewards.find(reward => reward.is_unlocked && !reward.is_claimed)

  const claimReward = async () => {
    if (!availableReward) return
    await window.electronAPI.db.run(
      `UPDATE rewards
       SET is_claimed = 1,
           claimed_at = datetime('now', 'localtime'),
           claim_note = ?
       WHERE id = ?`,
      ['首页快捷兑换', availableReward.id]
    )
    await window.electronAPI.db.run(
      `INSERT INTO reward_claim_logs (reward_id, reward_name, note)
       VALUES (?, ?, ?)`,
      [availableReward.id, availableReward.name, '首页快捷兑换']
    )
    await loadRewards()
    window.dispatchEvent(new CustomEvent('play-ceremony', {
      detail: {
        type: 'reward',
        title: '全班奖励已兑换',
        subtitle: availableReward.name,
      },
    }))
    window.dispatchEvent(new CustomEvent('class-data-refresh', { detail: { reason: 'reward-claimed' } }))
    setRewardMessage(`已兑换：${availableReward.name}`)
    setAutoBubble('奖励兑现啦，全班的努力被认真保存了')
    setShowAutoBubble(true)
    setTimeout(() => setShowAutoBubble(false), 4200)
    setTimeout(() => setRewardMessage(''), 2600)
  }

  const expPercent = useMemo(() => {
    if (!status) return 0
    const base = 50
    const mult = 1.5
    const needed = Math.floor(base * Math.pow(mult, status.level - 1))
    return Math.min(100, Math.floor((status.exp / needed) * 100))
  }, [status])

  if (!status) {
    return (
      <div className="flex h-full items-center justify-center">
        <img src={petChild} className="h-44 w-44 scale-125 animate-pulse-soft object-contain" />
      </div>
    )
  }

  const emoji = PET_EMOJI[status.stage]?.[currentState] ?? '🐱'
  const defaultArt = DEFAULT_PET_ART[status.stage] ?? petAdult
  const sickFilter = currentState === 'sick' ? 'filter-sick' : ''
  const animClass = currentState === 'evolving'
    ? 'animate-wiggle'
    : currentState === 'happy'
      ? 'animate-bounce-soft'
      : 'animate-float'
  const healthPercent = Math.max(0, Math.min(100, (status.health / status.max_health) * 100))
  const nextReward = rewards.find(reward => !reward.is_unlocked && reward.required_level > status.level)

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[8px] border border-pet-line/80 bg-white/70 shadow-card">
      <div className="flex items-center justify-between border-b border-pet-line/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-pet-sage">CLASS PET</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <h2 className="font-display text-xl font-bold text-pet-ink">{status.name}</h2>
            <span className="rounded-full bg-pet-butter/45 px-2 py-0.5 text-xs font-bold text-pet-ink">Lv.{status.level}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-pet-ink">{STAGE_LABELS[status.stage]}</div>
          <div className="text-xs text-pet-ink/45">{STAGE_CAPTIONS[status.stage]}</div>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_28%,rgba(255,224,138,0.36),transparent_34%),radial-gradient(circle_at_72%_68%,rgba(116,214,190,0.22),transparent_28%),linear-gradient(180deg,rgba(255,253,247,0.95),rgba(223,246,240,0.76))] px-4 pb-12 pt-3">
        {encouragementBubble.visible ? (
          <div className="absolute left-1/2 top-4 z-20 w-[min(430px,calc(100%-32px))] -translate-x-1/2 animate-fade-in-up">
            <div className="rounded-[8px] border border-pet-coral/25 bg-white/96 px-4 py-3 text-left shadow-float">
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl shadow-card ${
                  encouragementBubble.loading ? 'animate-pulse-soft bg-pet-butter/70' : 'bg-pet-mint/35'
                }`}>
                  {encouragementBubble.loading ? '✨' : '💬'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-black uppercase tracking-[0.16em] text-pet-coral">CLASS HIGH FIVE</div>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-pet-ink">
                    {encouragementBubble.message}
                  </p>
                </div>
              </div>
              {!encouragementBubble.loading && (
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={highFiveEncouragement}
                    aria-label="和班宠击掌，收起鼓舞"
                    title="和班宠击掌，收起鼓舞"
                    className="touch-btn min-h-[40px] bg-pet-ink px-4 py-2 text-sm font-black text-white shadow-card hover:bg-pet-coral"
                  >
                    <span className="mr-1 text-lg leading-none">🙌</span>
                    击掌
                  </button>
                </div>
              )}
            </div>
            <div className="mx-auto -mt-1.5 h-3 w-3 rotate-45 border-b border-r border-pet-coral/25 bg-white" />
          </div>
        ) : (
          <div className={`absolute top-4 z-10 transition-all duration-300 ${showAutoBubble ? 'opacity-100 translate-y-0' : 'pointer-events-none -translate-y-1 opacity-0'}`}>
            <div className="max-w-[260px] rounded-[8px] border border-pet-line bg-white/95 px-4 py-2 text-center shadow-float">
              <p className="text-sm font-semibold text-pet-ink">{autoBubble}</p>
            </div>
            <div className="mx-auto -mt-1.5 h-3 w-3 rotate-45 border-b border-r border-pet-line bg-white" />
          </div>
        )}

        <button
          onClick={handlePetClick}
          className={`relative flex items-center justify-center outline-none transition-all duration-500 active:scale-95 ${animClass} ${sickFilter}`}
          style={{
            width: `min(${14 * scale}rem, 92%)`,
            height: `min(${14 * scale}rem, calc(100% - 20px))`,
          }}
          aria-label="班宠互动"
        >
          <div className="absolute bottom-4 h-10 w-3/4 rounded-full bg-pet-ink/10 blur-xl" />
          {assetPath && assetType !== 'emoji' ? (
            <LocalMedia
              filePath={assetPath}
              mediaType={assetType}
              className="relative h-full w-full scale-[1.35] object-contain drop-shadow-[0_18px_28px_rgba(38,51,60,0.18)] lg:scale-[1.65]"
              fallback={<img src={defaultArt} className="relative h-full w-full scale-[1.35] object-contain lg:scale-[1.65]" />}
            />
          ) : (
            <img
              src={defaultArt}
              className="relative h-full w-full scale-[1.35] object-contain drop-shadow-[0_18px_28px_rgba(38,51,60,0.18)] lg:scale-[1.65]"
              alt={emoji}
            />
          )}
        </button>

        <div className={`absolute bottom-4 rounded-full px-3 py-1 text-xs font-bold shadow-card ${
          currentState === 'sick'
            ? 'bg-state-danger/10 text-state-danger'
            : currentState === 'evolving'
              ? 'bg-pet-lavender/20 text-pet-ink'
              : 'bg-pet-mint/20 text-pet-sage'
        }`}>
          {STATE_LABELS[currentState]}
        </div>
      </div>

      <div className="min-h-0 space-y-3 overflow-y-auto border-t border-pet-line/70 bg-pet-paper/85 px-4 py-3 touch-scroll lg:border-l lg:border-t-0">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-pet-ink/60">
              <span>经验</span><span>{expPercent}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white shadow-inner-soft">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pet-peach to-pet-coral transition-all duration-700"
                style={{ width: `${expPercent}%` }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold text-pet-ink/60">
              <span>健康</span><span>{status.health}/{status.max_health}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white shadow-inner-soft">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  status.health > 50 ? 'bg-pet-mint' : status.health > 20 ? 'bg-state-warning' : 'bg-state-danger'
                }`}
                style={{ width: `${healthPercent}%` }}
              />
            </div>
          </div>
        </div>

        {currentState === 'sick' && (
          <div className="animate-fade-in-up">
            <div className="mb-1 flex justify-between text-xs font-semibold text-state-danger">
              <span>治愈进度</span><span>{status.sick_progress}/{status.sick_required}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white shadow-inner-soft">
              <div
                className="h-full rounded-full bg-state-danger transition-all duration-500"
                style={{ width: `${(status.sick_progress / status.sick_required) * 100}%` }}
              />
            </div>
          </div>
        )}

        {(availableReward || nextReward) && (
          <div className={`rounded-[8px] border px-3 py-2 transition-all ${
            availableReward
              ? 'border-pet-coral/35 bg-pet-butter/45 shadow-card'
              : 'border-pet-line/70 bg-white/80'
          }`}>
            <div className="text-[11px] font-semibold text-pet-ink/45">
              {availableReward ? '可兑换全班奖励' : '下一个全班奖励'}
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-pet-ink">
                  {availableReward?.name || nextReward?.name}
                </span>
                {rewardMessage && <span className="mt-0.5 block text-xs font-bold text-state-success">{rewardMessage}</span>}
              </div>
              {availableReward ? (
                <button
                  onClick={claimReward}
                  className="touch-btn min-h-[36px] min-w-[92px] bg-pet-coral px-3 py-1.5 text-xs font-black text-white shadow-card"
                >
                  兑换奖励
                </button>
              ) : (
                <span className="shrink-0 rounded-full bg-pet-butter/55 px-2 py-0.5 text-xs font-bold text-pet-ink">
                  Lv.{nextReward?.required_level}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-pet-ink/50">大小</span>
          <input
            type="range"
            min="0.8"
            max="2.0"
            step="0.05"
            value={scale}
            onChange={e => handleScaleChange(Number(e.target.value))}
            className="h-2 flex-1 accent-pet-coral"
          />
        </div>

        <div className="rounded-[8px] border border-pet-line/70 bg-white/78 p-2">
          <div className="mb-2 h-20 overflow-y-auto text-xs touch-scroll">
            {chatHistory.length === 0 && (
              <div className="flex h-full items-center justify-center text-pet-ink/35">班宠在线</div>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`mb-1 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <span className={`max-w-[86%] rounded-[8px] px-2.5 py-1 ${
                  msg.role === 'user' ? 'bg-pet-sky/25 text-pet-ink' : 'bg-pet-mint/20 text-pet-ink/80'
                }`}>
                  {msg.text}
                </span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="flex gap-2">
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendChat()}
              placeholder="和班宠说一句..."
              className="min-w-0 flex-1 rounded-[8px] border border-pet-line/80 bg-white px-3 py-2 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/45"
            />
            <button
              onClick={sendChat}
              className="touch-btn min-w-[58px] bg-pet-ink px-3 py-2 text-sm text-white hover:bg-pet-coral"
            >
              发送
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
