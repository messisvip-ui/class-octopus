import { useEffect, useState, useCallback } from 'react'
import { usePetStore } from '../stores/petStore'
import { useStudentStore } from '../stores/studentStore'
import { useSound } from '../hooks/useSound'
import { getAiResponse } from '../lib/aiService'
import TaskQuickPanel from './TaskQuickPanel'
import { useUndoStore } from '../stores/undoStore'
import { useSettingsStore } from '../stores/settingsStore'
import type { BehaviorCard, PetStatus } from '../types'

interface ScorePopup {
  id: number
  text: string
  x: number
  y: number
  color: string
}

interface ScorePanelProps {
  showTasks?: boolean
}

export default function ScorePanel({ showTasks = true }: ScorePanelProps) {
  const behaviorCards = usePetStore(s => s.behaviorCards)
  const loadBehaviorCards = usePetStore(s => s.loadBehaviorCards)
  const addExp = usePetStore(s => s.addExp)
  const loseHealth = usePetStore(s => s.loseHealth)
  const updateAiCounter = usePetStore(s => s.updateAiCounter)
  const status = usePetStore(s => s.status)

  const selectedIds = useStudentStore(s => s.selectedIds)
  const students = useStudentStore(s => s.students)
  const clearSelection = useStudentStore(s => s.clearSelection)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const setLastAction = useUndoStore(s => s.setLastAction)
  const lowHealthProtection = useSettingsStore(s => (s.settings['low_health_protection'] || 'true') === 'true')

  const [activeTab, setActiveTab] = useState<'all' | 'habits' | 'character'>('all')
  const [popups, setPopups] = useState<ScorePopup[]>([])
  const [showAiBubble, setShowAiBubble] = useState(false)
  const [aiMessage, setAiMessage] = useState('')

  const { play } = useSound()

  useEffect(() => {
    loadBehaviorCards()
  }, [loadBehaviorCards])

  useEffect(() => {
    if (popups.length > 0) {
      const timer = setTimeout(() => {
        setPopups(prev => prev.slice(1))
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [popups])

  const filteredCards = activeTab === 'all'
    ? behaviorCards
    : behaviorCards.filter(c => c.category === activeTab)

  const selectedStudents = students.filter(s => selectedIds.includes(s.id))
  const selectedPreview = selectedStudents.slice(0, 3).map(s => s.name).join('、')
  const hasSelection = selectedIds.length > 0

  const handleScore = useCallback(async (card: BehaviorCard) => {
    if (selectedIds.length === 0) return

    const selectedStudents = students.filter(s => selectedIds.includes(s.id))
    const isPositive = card.points > 0
    if (!isPositive && lowHealthProtection && status && status.health < 20) {
      setAiMessage('健康值很低啦，先用表扬和修复任务把班宠照顾回来吧')
      setShowAiBubble(true)
      setTimeout(() => setShowAiBubble(false), 4500)
      return
    }

    const beforePetStatus = await window.electronAPI.db.get(
      'SELECT * FROM pet_status WHERE id = 1'
    )
    const actionGroupId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

    for (const student of selectedStudents) {
      if (isPositive) {
        await addExp(card.points, student.name, card.name)
      } else {
        await loseHealth(Math.abs(card.points), student.name, card.name)
      }
      await window.electronAPI.db.run(
        `UPDATE scoring_logs
         SET action_group_id = ?
         WHERE id IN (
           SELECT id FROM scoring_logs
           WHERE student_id = ? AND behavior_name = ?
           ORDER BY id DESC LIMIT 1
         )`,
        [actionGroupId, student.id, card.name]
      )
    }

    play(isPositive ? 'score_positive' : 'score_negative')

    const shouldTriggerAi = await updateAiCounter()
    if (shouldTriggerAi) {
      const scenario = isPositive ? 'positive' : 'negative'
      const msg = await getAiResponse(scenario, {
        studentName: selectedStudents[0]?.name || '同学',
        behaviorName: card.name,
        points: Math.abs(card.points),
      })
      setAiMessage(msg)
      setShowAiBubble(true)
      setTimeout(() => setShowAiBubble(false), 4000)
    }

    const newPopup: ScorePopup = {
      id: Date.now(),
      text: isPositive
        ? `+${card.points * selectedIds.length} EXP`
        : `-${Math.abs(card.points) * selectedIds.length} 健康`,
      x: Math.random() * 100 + 120,
      y: Math.random() * 40 + 110,
      color: isPositive ? 'text-state-success' : 'text-state-danger',
    }
    setPopups(prev => [...prev, newPopup])

    if (beforePetStatus) {
      setLastAction({
        id: actionGroupId,
        label: `${isPositive ? '加分' : '提醒'}：${card.name} · ${selectedIds.length}人`,
        createdAt: Date.now(),
        expiresAt: Date.now() + 10000,
        beforePetStatus: beforePetStatus as PetStatus,
        entries: selectedStudents.map(student => ({
          studentId: student.id,
          points: card.points,
          behaviorName: card.name,
        })),
      })
    }

    clearSelection()
    loadStudents()
  }, [selectedIds, students, lowHealthProtection, status, addExp, loseHealth, updateAiCounter, clearSelection, loadStudents, play, setLastAction])

  const renderCard = (card: BehaviorCard) => {
    const isPositive = card.points > 0
    const blockedByHealth = !isPositive && lowHealthProtection && Boolean(status && status.health < 20)
    return (
      <button
        key={card.id}
        onClick={() => handleScore(card)}
        disabled={!hasSelection || blockedByHealth}
        className={`
          touch-card flex min-h-[88px] flex-col justify-between p-2.5 text-left
          ${hasSelection && !blockedByHealth ? 'hover:-translate-y-0.5 hover:shadow-soft active:scale-95' : 'cursor-not-allowed opacity-65 grayscale-[0.2]'}
          ${isPositive ? 'border-l-4 border-l-pet-coral' : 'border-l-4 border-l-state-danger/70 bg-white/75'}
        `}
      >
        <div className="flex items-start justify-between gap-1">
          <span className="text-2xl leading-none">{card.icon}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
            isPositive ? 'bg-state-success/10 text-state-success' : 'bg-state-danger/10 text-state-danger'
          }`}>
            {isPositive ? `+${card.points}` : card.points}
          </span>
        </div>
        <span className="mt-2 text-sm font-bold leading-tight text-pet-ink">{card.name}</span>
        {blockedByHealth && <span className="mt-1 text-[10px] font-bold text-state-warning">先修复健康</span>}
      </button>
    )
  }

  const positiveCards = filteredCards.filter(c => c.points > 0)
  const negativeCards = filteredCards.filter(c => c.points < 0)

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {popups.map(p => (
        <div
          key={p.id}
          className={`score-popup pointer-events-none absolute z-50 text-lg font-bold ${p.color}`}
          style={{ left: p.x, top: p.y }}
        >
          {p.text}
        </div>
      ))}

      <div className="shrink-0 border-b border-pet-line/80 bg-white/70 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-pet-sage">ACTIONS</div>
            <div className="mt-0.5 text-lg font-bold text-pet-ink">行为指令</div>
          </div>
          <div className="flex rounded-full border border-pet-line bg-white p-1">
            {(['all', 'habits', 'character'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`min-h-[38px] rounded-full px-3 text-sm font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-pet-ink text-white shadow-card'
                    : 'text-pet-ink/55 hover:bg-pet-mint/20'
                }`}
              >
                {tab === 'all' ? '全部' : tab === 'habits' ? '习惯' : '品格'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`flex shrink-0 items-center justify-between border-b border-pet-line/70 px-4 py-2 ${
        hasSelection ? 'bg-pet-pink/55' : 'bg-pet-paper/70'
      }`}>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-pet-ink/45">当前对象</div>
          <div className="truncate text-sm font-bold text-pet-ink">
            {hasSelection
              ? `${selectedPreview}${selectedIds.length > 3 ? ` 等 ${selectedIds.length} 人` : ''}`
              : '未选择'}
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${
          hasSelection ? 'bg-pet-coral text-white' : 'bg-white text-pet-ink/45'
        }`}>
          {selectedIds.length}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 touch-scroll">
        {positiveCards.length > 0 && (
          <section className="mb-4">
            <div className="mb-2 flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-pet-ink">加分项</h3>
              <span className="text-xs font-semibold text-state-success">{positiveCards.length} 项</span>
            </div>
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}
            >
              {positiveCards.map(renderCard)}
            </div>
          </section>
        )}

        {negativeCards.length > 0 && (
          <section className="mb-4">
            <div className="mb-2 flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-pet-ink">提醒项</h3>
              <span className="text-xs font-semibold text-state-danger">{negativeCards.length} 项</span>
            </div>
            {lowHealthProtection && status && status.health < 20 && (
              <div className="mb-2 rounded-[8px] bg-state-warning/12 px-3 py-2 text-xs font-bold text-state-warning">
                班宠健康低于 20，提醒项已暂缓。建议先通过正向行为或修复任务恢复健康。
              </div>
            )}
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}
            >
              {negativeCards.map(renderCard)}
            </div>
          </section>
        )}

        {showTasks && <TaskQuickPanel />}
      </div>

      {showAiBubble && (
        <div className="absolute left-1/2 top-1/2 z-50 mb-2 -translate-x-1/2 -translate-y-full animate-pop">
          <div className="max-w-[260px] rounded-[8px] border border-pet-line bg-white px-4 py-3 text-center shadow-float">
            <p className="text-sm font-semibold leading-relaxed text-pet-ink">{aiMessage}</p>
          </div>
          <div className="mx-auto -mt-1.5 h-3 w-3 rotate-45 border-b border-r border-pet-line bg-white" />
        </div>
      )}
    </div>
  )
}
