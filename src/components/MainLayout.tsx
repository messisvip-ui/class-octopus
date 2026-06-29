import { useEffect, useCallback, useMemo, useState } from 'react'
import PetDisplay from './PetDisplay'
import StudentGrid from './StudentGrid'
import ScorePanel from './ScorePanel'
import TaskQuickPanel from './TaskQuickPanel'
import SoundManager from './SoundManager'
import AiManager from './AiManager'
import Leaderboard from './Leaderboard'
import TaskLeaderboard from './TaskLeaderboard'
import AnnouncementBar from './AnnouncementBar'
import ModeLockBar from './ModeLockBar'
import ScreenLockOverlay from './ScreenLockOverlay'
import UndoToast from './UndoToast'
import TodayRecordsPanel from './TodayRecordsPanel'
import StudentMotivationBar from './StudentMotivationBar'
import { usePetStore } from '../stores/petStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useStudentStore } from '../stores/studentStore'
import { useSound } from '../hooks/useSound'
import appIcon from '../assets/icon.png'

type HomeTool = 'students' | 'actions' | 'tasks'

interface MainLayoutProps {
  onOpenSettings: () => void
  onTogglePetMode: () => void
}

export default function MainLayout({ onOpenSettings, onTogglePetMode }: MainLayoutProps) {
  const loadPetStatus = usePetStore(s => s.loadPetStatus)
  const loadBehaviorCards = usePetStore(s => s.loadBehaviorCards)
  const loadRewards = usePetStore(s => s.loadRewards)
  const loadSettings = useSettingsStore(s => s.loadSettings)
  const status = usePetStore(s => s.status)
  const rewards = usePetStore(s => s.rewards)
  const students = useStudentStore(s => s.students)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const selectedIds = useStudentStore(s => s.selectedIds)

  const { toggleMute } = useSound()
  const soundEnabled = useSettingsStore(s => (s.settings['sound_enabled'] || 'true') === 'true')
  const bgImage = useSettingsStore(s => s.settings['bg_image'] || '')
  const bgOpacity = useSettingsStore(s => s.settings['bg_opacity'] || '0.3')
  const appTitle = useSettingsStore(s => s.getSetting('class_name', '班级神兽养成'))
  const teacherName = useSettingsStore(s => s.getSetting('teacher_name', '班主任'))
  const appMode = useSettingsStore(s => s.settings['app_mode'] || 'class')
  const [bgUrl, setBgUrl] = useState('')
  const [activeTool, setActiveTool] = useState<HomeTool | null>(null)

  useEffect(() => {
    if (bgImage) {
      window.electronAPI.files.readAsDataUrl(bgImage).then(r => {
        if (r.success && r.dataUrl) setBgUrl(r.dataUrl)
      })
    } else {
      setBgUrl('')
    }
  }, [bgImage])

  useEffect(() => {
    loadPetStatus()
    loadBehaviorCards()
    loadRewards()
    loadSettings()
    loadStudents()
  }, [loadPetStatus, loadBehaviorCards, loadRewards, loadSettings, loadStudents])

  const expPercent = useMemo(() => {
    if (!status) return 0
    const needed = Math.floor(50 * Math.pow(1.5, status.level - 1))
    return Math.min(100, Math.floor((status.exp / needed) * 100))
  }, [status])

  const classPulse = status
    ? status.total_positive_count + status.total_negative_count
    : 0
  const availableRewards = rewards.filter(r => r.is_unlocked && !r.is_claimed).length
  const nextReward = rewards.find(r => !r.is_unlocked && (status?.level ?? 1) < r.required_level)

  return (
    <div className="app-stage relative flex h-full flex-col overflow-hidden">
      {bgUrl && (
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            backgroundImage: `url(${bgUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: parseFloat(bgOpacity),
          }}
        />
      )}

      <div className="relative z-10 flex h-full min-h-0 flex-col">
        <SoundManager />
        <AiManager />
        <UndoToast />
        <ScreenLockOverlay />

        <header className="top-command-bar flex min-h-[72px] shrink-0 items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img src={appIcon} className="h-12 w-12 rounded-[8px] shadow-card" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold text-pet-ink lg:text-2xl">{appTitle}</h1>
              <div className="mt-0.5 flex items-center gap-2 text-xs font-medium text-pet-ink/55">
                <span>{teacherName}</span>
                <span className="h-1 w-1 rounded-full bg-pet-sage/50" />
                <span>{students.length || 0} 名学生</span>
              </div>
            </div>
          </div>

          <div className={`hidden items-center gap-2 xl:flex ${appMode === 'class' ? 'opacity-80' : ''}`}>
            <div className="toolbar-chip">
              <span className="text-pet-coral">Lv.{status?.level ?? 1}</span>
              <span className="h-2 w-24 overflow-hidden rounded-full bg-pet-line">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-pet-peach to-pet-coral transition-all"
                  style={{ width: `${expPercent}%` }}
                />
              </span>
            </div>
            <div className="toolbar-chip">
              <span className="text-pet-sage">健康</span>
              <strong>{status?.health ?? 100}%</strong>
            </div>
            <div className="toolbar-chip">
              <span>本节互动</span>
              <strong>{classPulse}</strong>
            </div>
            <div className={`toolbar-chip ${selectedIds.length > 0 ? 'border-pet-coral bg-pet-pink/70 text-pet-ink' : ''}`}>
              <span>已选</span>
              <strong>{selectedIds.length}</strong>
            </div>
            <div className={`toolbar-chip ${availableRewards > 0 ? 'border-pet-coral bg-pet-butter/70 text-pet-ink' : ''}`}>
              <span>奖励</span>
              <strong>{availableRewards > 0 ? `${availableRewards}个可兑` : nextReward ? `Lv.${nextReward.required_level}` : '已齐'}</strong>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ModeLockBar />
            <TodayRecordsPanel />
            {appMode !== 'class' && (
              <>
                <Leaderboard />
                <TaskLeaderboard />
                <button
                  onClick={toggleMute}
                  className="touch-btn h-12 w-12 bg-white/80 p-0 text-xl text-pet-ink shadow-card hover:bg-pet-butter/60"
                  title="音效开关"
                >
                  {soundEnabled ? '🔊' : '🔇'}
                </button>
                <button
                  onClick={onTogglePetMode}
                  className="touch-btn bg-pet-mint/35 px-4 py-2 text-sm font-bold text-pet-ink shadow-card hover:bg-pet-mint/60"
                >
                  桌宠
                </button>
                <button
                  onClick={onOpenSettings}
                  className="touch-btn h-12 w-12 bg-pet-ink p-0 text-xl text-white shadow-card hover:bg-pet-coral"
                  title="设置"
                >
                  ⚙️
                </button>
              </>
            )}
          </div>
        </header>

        <AnnouncementBar />
        <StudentMotivationBar />

        <main className="relative flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
          <section className="workspace-panel min-h-0 flex-1 overflow-hidden">
            <PetDisplay />
          </section>

          <HomeToolDock
            activeTool={activeTool}
            selectedCount={selectedIds.length}
            onSelectTool={tool => setActiveTool(current => current === tool ? null : tool)}
          />

          {activeTool && (
            <HomeToolDrawer
              activeTool={activeTool}
              selectedCount={selectedIds.length}
              onClose={() => setActiveTool(null)}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function HomeToolDock({
  activeTool,
  selectedCount,
  onSelectTool,
}: {
  activeTool: HomeTool | null
  selectedCount: number
  onSelectTool: (tool: HomeTool) => void
}) {
  const tools: Array<{ key: HomeTool; icon: string; label: string; hint: string }> = [
    { key: 'students', icon: '👥', label: '学生', hint: selectedCount > 0 ? `已选 ${selectedCount}` : '点名选择' },
    { key: 'actions', icon: '⭐', label: '行为', hint: selectedCount > 0 ? '加分提醒' : '先选学生' },
    { key: 'tasks', icon: '📋', label: '任务', hint: '快速完成' },
  ]

  return (
    <div className="z-[120] flex shrink-0 justify-center">
      <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-[8px] border border-pet-line/80 bg-white/88 px-3 py-2 shadow-float backdrop-blur-md">
        <div className={`flex min-h-[52px] min-w-[110px] items-center justify-center rounded-[8px] px-4 text-sm font-black ${
          selectedCount > 0 ? 'bg-pet-coral text-white' : 'bg-pet-paper text-pet-ink/55'
        }`}>
          已选 {selectedCount}
        </div>
        {tools.map(tool => {
          const active = activeTool === tool.key
          return (
            <button
              key={tool.key}
              onClick={() => onSelectTool(tool.key)}
              className={`min-h-[58px] min-w-[126px] rounded-[8px] border px-4 py-2 text-left transition-all active:scale-95 ${
                active
                  ? 'border-pet-coral bg-pet-ink text-white shadow-soft'
                  : 'border-pet-line bg-white text-pet-ink shadow-card hover:border-pet-mint'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl leading-none">{tool.icon}</span>
                <span className="text-sm font-black">{tool.label}</span>
              </div>
              <div className={`mt-0.5 text-xs font-bold ${active ? 'text-white/68' : 'text-pet-ink/45'}`}>{tool.hint}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function HomeToolDrawer({
  activeTool,
  selectedCount,
  onClose,
}: {
  activeTool: HomeTool
  selectedCount: number
  onClose: () => void
}) {
  const titleMap: Record<HomeTool, { eyebrow: string; title: string; desc: string }> = {
    students: { eyebrow: 'ROSTER', title: '学生名单', desc: '先点学生，再展开行为或任务。' },
    actions: { eyebrow: 'ACTIONS', title: '行为指令', desc: selectedCount > 0 ? `当前已选 ${selectedCount} 人。` : '请选择学生后再加分或提醒。' },
    tasks: { eyebrow: 'TASKS', title: '课堂任务', desc: selectedCount > 0 ? `给已选 ${selectedCount} 人完成任务。` : '请选择学生后再完成任务。' },
  }
  const meta = titleMap[activeTool]

  return (
    <div className="pointer-events-none absolute inset-0 z-[130]">
      <button
        aria-label="收起工具"
        onClick={onClose}
        className="pointer-events-auto absolute inset-0 bg-pet-ink/10 backdrop-blur-[1px]"
      />
      <aside className="pointer-events-auto absolute bottom-3 right-3 top-3 flex w-[min(560px,calc(100vw-24px))] flex-col overflow-hidden rounded-[8px] border border-pet-line bg-pet-paper shadow-float animate-fade-in-up">
        <div className="flex shrink-0 items-center justify-between border-b border-pet-line/75 bg-white/86 px-4 py-3">
          <div className="min-w-0">
            <div className="text-xs font-black uppercase tracking-[0.16em] text-pet-sage">{meta.eyebrow}</div>
            <h2 className="mt-0.5 text-lg font-black text-pet-ink">{meta.title}</h2>
            <p className="mt-0.5 text-xs font-semibold text-pet-ink/45">{meta.desc}</p>
          </div>
          <button onClick={onClose} className="touch-btn h-10 min-h-0 w-10 min-w-0 bg-pet-ink p-0 text-sm text-white">✕</button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          {activeTool === 'students' && <StudentGrid />}
          {activeTool === 'actions' && <ScorePanel showTasks={false} />}
          {activeTool === 'tasks' && (
            <div className="h-full overflow-y-auto bg-white/45 p-4 touch-scroll">
              <TaskQuickPanel />
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
