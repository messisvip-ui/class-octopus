import { useState, useEffect, useCallback } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { useStudentStore } from '../stores/studentStore'
import SoundSettings from './SoundSettings'
import AssetSettings from './AssetSettings'
import BehaviorCardManager from './BehaviorCardManager'
import TaskManager from './TaskManager'
import RewardManager from './RewardManager'
import BirthdayManager from './BirthdayManager'
import AnnouncementManager from './AnnouncementManager'
import DiaryManager from './DiaryManager'
import StatsManager from './StatsManager'
import StudentAvatarList from './StudentAvatarList'
import GroupManager from './GroupManager'
import HomeSummaryManager from './HomeSummaryManager'
import DataHealthManager from './DataHealthManager'
import RitualManager from './RitualManager'
import { getAiResponse } from '../lib/aiService'
import { callDeepSeekAPI } from '../lib/aiService'

interface SettingsPageProps {
  onBack: () => void
  onTogglePetMode: () => void
}

export default function SettingsPage({ onBack, onTogglePetMode }: SettingsPageProps) {
  const getSetting = useSettingsStore(s => s.getSetting)
  const setSetting = useSettingsStore(s => s.setSetting)
  const settings = useSettingsStore(s => s.settings)
  const loadStudents = useStudentStore(s => s.loadStudents)

  const [activeSection, setActiveSection] = useState<'general' | 'ai' | 'import' | 'groups' | 'behaviors' | 'tasks' | 'rewards' | 'birthday' | 'announcements' | 'diary' | 'homeSummary' | 'stats' | 'dataHealth' | 'rituals' | 'assets' | 'sounds' | 'backup'>('general')

  // General settings - local state, synced from settings on load only
  const [petName, setPetName] = useState('小神兽')
  const [className, setClassName] = useState('我的班级')
  const [teacherName, setTeacherName] = useState('班主任')

  // Sync from settings once when loaded
  useEffect(() => {
    if (settings['pet_name'] !== undefined) setPetName(settings['pet_name'] ?? '小神兽')
    if (settings['class_name'] !== undefined) setClassName(settings['class_name'] ?? '我的班级')
    if (settings['teacher_name'] !== undefined) setTeacherName(settings['teacher_name'] ?? '班主任')
    if (settings['ai_api_key'] !== undefined) setApiKey(settings['ai_api_key'] ?? '')
    if (settings['ai_system_prompt'] !== undefined) setSystemPrompt(settings['ai_system_prompt'] ?? '')
    if (settings['ai_enabled'] !== undefined) setAiEnabled(settings['ai_enabled'] === 'true')
  }, [settings])

  // AI settings
  const [apiKey, setApiKey] = useState(getSetting('ai_api_key', ''))
  const [systemPrompt, setSystemPrompt] = useState(getSetting('ai_system_prompt', ''))
  const [aiEnabled, setAiEnabled] = useState(getSetting('ai_enabled', 'false') === 'true')

  // Import
  const [pasteText, setPasteText] = useState('')
  const [importResult, setImportResult] = useState<string | null>(null)

  const handleSaveGeneral = async () => {
    await setSetting('class_name', className)
    await setSetting('teacher_name', teacherName)
    await setSetting('pet_name', petName)
    // Also save pet name to pet_status for the pet display
    await window.electronAPI.db.run(
      'UPDATE pet_status SET name = ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = 1',
      [petName]
    )
    setImportResult('✅ 设置已保存')
    setTimeout(() => setImportResult(null), 2000)
  }

  const handleSaveAi = async () => {
    await setSetting('ai_api_key', apiKey)
    await setSetting('ai_system_prompt', systemPrompt)
    await setSetting('ai_enabled', String(aiEnabled))
    setImportResult('✅ AI 设置已保存')
    setTimeout(() => setImportResult(null), 2000)
  }

  const handleImportStudents = async () => {
    if (!pasteText.trim()) {
      setImportResult('⚠️ 请先粘贴学生数据')
      return
    }
    try {
      const result = await window.electronAPI.clipboard.parseStudentList(pasteText)
      if (result.valid > 0) {
        // Save valid students to DB
        const validStudents = result.students.filter(s => s.isValid)
        for (const s of validStudents) {
          await window.electronAPI.db.run(
            'INSERT OR REPLACE INTO students (student_id, name) VALUES (?, ?)',
            [s.student_id, s.name]
          )
        }
        await loadStudents()
        setImportResult(`✅ 成功导入 ${result.valid} 名学生`)
        setPasteText('')
      }
      if (result.errors.length > 0) {
        setImportResult(prev => (prev || '') + `\n⚠️ ${result.errors.length} 条错误: ${result.errors.slice(0, 3).join('; ')}`)
      }
    } catch (e) {
      setImportResult(`❌ 导入失败: ${e}`)
    }
    setTimeout(() => setImportResult(null), 5000)
  }

  const handleExportData = async () => {
    const result = await window.electronAPI.files.exportData()
    if (result.success) {
      await setSetting('last_backup_date', new Date().toISOString().slice(0, 10))
      setImportResult(`✅ 数据已导出到: ${result.path}`)
    } else if (!result.canceled) {
      setImportResult('❌ 导出失败')
    }
    setTimeout(() => setImportResult(null), 3000)
  }

  const handleImportData = async () => {
    const result = await window.electronAPI.files.importData()
    if (result.success) {
      setImportResult('✅ 数据导入成功')
      await loadStudents()
    } else if (!result.canceled) {
      setImportResult(`❌ 导入失败: ${result.error}`)
    }
    setTimeout(() => setImportResult(null), 3000)
  }

  const sections = [
    { key: 'general' as const, label: '🏠 常规', icon: '🏠' },
    { key: 'import' as const, label: '📋 学生', icon: '📋' },
    { key: 'groups' as const, label: '👥 小组', icon: '👥' },
    { key: 'ai' as const, label: '🤖 AI', icon: '🤖' },
    { key: 'behaviors' as const, label: '🎯 行为', icon: '🎯' },
    { key: 'tasks' as const, label: '📋 任务', icon: '📋' },
    { key: 'rewards' as const, label: '🏅 奖励', icon: '🏅' },
    { key: 'birthday' as const, label: '🎂 生日', icon: '🎂' },
    { key: 'announcements' as const, label: '📢 公告', icon: '📢' },
    { key: 'diary' as const, label: '📖 日记', icon: '📖' },
    { key: 'homeSummary' as const, label: '🏡 家校', icon: '🏡' },
    { key: 'stats' as const, label: '📊 统计', icon: '📊' },
    { key: 'dataHealth' as const, label: '🩺 体检', icon: '🩺' },
    { key: 'rituals' as const, label: '✨ 仪式', icon: '✨' },
    { key: 'assets' as const, label: '🎨 素材', icon: '🎨' },
    { key: 'sounds' as const, label: '🔊 音效', icon: '🔊' },
    { key: 'backup' as const, label: '💾 备份', icon: '💾' },
  ]

  return (
    <div className="app-stage flex h-full flex-col overflow-hidden">
      {/* Header */}
      <header className="top-command-bar flex min-h-[70px] shrink-0 items-center gap-3 px-4 py-3">
        <button
          onClick={onBack}
          className="touch-btn h-12 w-12 bg-white/80 p-0 text-xl text-pet-ink shadow-card hover:bg-pet-mint/25"
        >
          ←
        </button>
        <div>
          <h1 className="font-display text-xl font-bold text-pet-ink">教师控制台</h1>
          <p className="text-xs font-medium text-pet-ink/45">班级、AI、素材与数据管理</p>
        </div>
        <div className="flex-1" />
        <button
          onClick={onTogglePetMode}
          className="touch-btn bg-pet-mint/35 px-4 py-2 text-sm font-bold text-pet-ink shadow-card hover:bg-pet-mint/60"
        >
          桌宠
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-pet-line/80 bg-pet-paper/72 p-3 lg:flex touch-scroll">
          {sections.map(s => (
            <button
              key={s.key}
              onClick={() => setActiveSection(s.key)}
              className={`flex min-h-[48px] items-center gap-3 px-4 text-left text-sm font-bold transition-all ${
                activeSection === s.key
                  ? 'bg-pet-ink text-white shadow-card'
                  : 'bg-white/75 text-pet-ink/70 hover:bg-pet-mint/20'
              }`}
              style={{ borderRadius: 8 }}
            >
              <span>{s.icon}</span>
              <span>{s.label.replace(`${s.icon} `, '')}</span>
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          <nav className="flex shrink-0 gap-2 overflow-x-auto border-b border-pet-line/80 bg-pet-paper/72 px-3 py-2 lg:hidden">
            {sections.map(s => (
              <button
                key={s.key}
                onClick={() => setActiveSection(s.key)}
                className={`touch-btn min-h-[44px] whitespace-nowrap px-3 py-2 text-xs font-bold ${
                  activeSection === s.key
                    ? 'bg-pet-ink text-white shadow-card'
                    : 'bg-white/75 text-pet-ink/70 hover:bg-pet-mint/20'
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 touch-scroll">
        {/* Feedback */}
        {importResult && (
          <div className="mb-3 p-3 bg-pet-mint/30 rounded-xl text-sm text-pet-chocolate animate-fade-in-up whitespace-pre-line">
            {importResult}
          </div>
        )}

        {/* General settings */}
        {activeSection === 'general' && (
          <div className="max-w-2xl space-y-4">
            <h2 className="text-lg font-bold text-pet-ink">常规设置</h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-pet-ink/55">宠物名字</label>
              <input
                type="text"
                value={petName}
                onChange={e => setPetName(e.target.value)}
                placeholder="小神兽"
                className="w-full rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm text-pet-ink focus:outline-none focus:ring-2 focus:ring-pet-mint/40"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-pet-ink/55">软件标题</label>
              <input
                type="text"
                value={className}
                onChange={e => setClassName(e.target.value)}
                className="w-full rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm text-pet-ink focus:outline-none focus:ring-2 focus:ring-pet-mint/40"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-pet-ink/55">班主任</label>
              <input
                type="text"
                value={teacherName}
                onChange={e => setTeacherName(e.target.value)}
                className="w-full rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm text-pet-ink focus:outline-none focus:ring-2 focus:ring-pet-mint/40"
              />
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">背景图片</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings['bg_image'] || ''}
                  onChange={e => setSetting('bg_image', e.target.value)}
                  placeholder="如 C:\wallpaper.jpg 或留空"
                  className="flex-1 px-3 py-2 bg-white rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate focus:outline-none focus:ring-2 focus:ring-pet-peach/40"
                />
                <button
                  onClick={async () => {
                    const input = document.createElement('input')
                    input.type = 'file'
                    input.accept = 'image/*'
                    input.onchange = async (ev) => {
                      const file = (ev.target as HTMLInputElement).files?.[0]
                      if (file) await setSetting('bg_image', file.path)
                    }
                    input.click()
                  }}
                  className="touch-btn bg-pet-peach/20 text-pet-chocolate text-xs px-3 py-1.5 rounded-full"
                >选择</button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">
                背景透明度: {settings['bg_opacity'] || '0.3'}
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(parseFloat(settings['bg_opacity'] || '0.3') * 100)}
                onChange={e => setSetting('bg_opacity', String(Number(e.target.value) / 100))}
                className="w-full accent-pet-peach"
              />
              <div className="flex justify-between text-[9px] text-pet-chocolate/30">
                <span>完全透明</span><span>完全不透明</span>
              </div>
            </div>

            <button
              onClick={handleSaveGeneral}
              className="touch-btn bg-pet-peach text-white px-6 py-2.5 rounded-full hover:bg-pet-coral active:scale-95 transition-all font-medium text-sm"
            >
              保存设置
            </button>
          </div>
        )}

        {/* Student import */}
        {activeSection === 'import' && (
          <div className="space-y-4 max-w-lg">
            <h2 className="text-base font-bold text-pet-chocolate">学生名单导入</h2>
            <p className="text-xs text-pet-chocolate/60">
              从 Excel 复制学号和姓名列（学号+Tab+姓名格式），粘贴到下方：
            </p>

            <textarea
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
              placeholder={"示例:\n2024001\t张三\n2024002\t李四\n2024003\t王五"}
              className="w-full h-40 px-3 py-2 bg-white rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate focus:outline-none focus:ring-2 focus:ring-pet-peach/40 resize-none"
            />

            <button
              onClick={handleImportStudents}
              className="touch-btn bg-pet-mint text-pet-chocolate px-6 py-2.5 rounded-full hover:bg-pet-mint/70 active:scale-95 transition-all font-medium text-sm"
            >
              📥 导入学生
            </button>

            <div className="mt-4">
              <h3 className="text-sm font-bold text-pet-chocolate mb-2">👤 学生头像管理（右键学生头像也可上传）</h3>
              <StudentAvatarList />
            </div>
          </div>
        )}

        {/* AI Settings */}
        {activeSection === 'ai' && (
          <div className="space-y-4 max-w-lg">
            <h2 className="text-base font-bold text-pet-chocolate">AI 对话与班宠性格</h2>

            <div className="flex items-center gap-3">
              <label className="text-sm text-pet-chocolate">启用 AI</label>
              <button
                onClick={() => setAiEnabled(!aiEnabled)}
                className={`w-12 h-6 rounded-full transition-all ${aiEnabled ? 'bg-pet-mint' : 'bg-gray-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-all mx-0.5 ${aiEnabled ? 'translate-x-6' : ''}`} />
              </button>
              <span className="text-xs text-pet-chocolate/40">（关闭则使用本地 Mock 对话）</span>
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">API 地址</label>
              <input
                type="text"
                value={getSetting('ai_api_base_url', 'https://api.deepseek.com')}
                onChange={e => setSetting('ai_api_base_url', e.target.value)}
                placeholder="https://api.deepseek.com"
                className="w-full px-3 py-2 bg-white rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate focus:outline-none focus:ring-2 focus:ring-pet-peach/40"
              />
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">DeepSeek API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full px-3 py-2 bg-white rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate focus:outline-none focus:ring-2 focus:ring-pet-peach/40"
              />
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">自定义班宠性格提示词</label>
              <textarea
                value={systemPrompt}
                onChange={e => setSystemPrompt(e.target.value)}
                placeholder="可以直接写你希望班宠怎样说话、怎样表扬、哪些词不要说。预设只是模板，老师可以完全自定义。"
                className="w-full h-36 px-3 py-2 bg-white rounded-xl border border-pet-peach/20 text-sm text-pet-chocolate focus:outline-none focus:ring-2 focus:ring-pet-peach/40 resize-none"
              />
              <p className="mt-1 text-[11px] text-pet-chocolate/45">预设人设只是快捷填充，修改这里并保存后就是自定义性格。</p>
            </div>

            <div>
              <label className="block text-xs text-pet-chocolate/60 mb-1">🎭 预设人设（点击直接切换）</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '🧸 萌系幼师', prompt: '你是一只刚出生的小神兽，性格软萌可爱，说话奶声奶气，喜欢用叠词，把同学们当最好的朋友。语气像幼儿园老师一样温柔。' },
                  { label: '🦸 热血伙伴', prompt: '你是一只充满活力的热血神兽，说话充满激情，喜欢用感叹号，把同学们当并肩作战的伙伴，总是元气满满地鼓励大家冲鸭！' },
                  { label: '🧙 睿智学长', prompt: '你是一只知识渊博的神兽学长，语气沉稳但不失幽默，偶尔引经据典，用智慧和经验引导同学们，适合中高年级。' },
                  { label: '🌸 温柔姐姐', prompt: '你是一只温柔体贴的神兽姐姐，说话轻声细语，善解人意，总是能发现每个同学身上的闪光点，用温暖的话语治愈人心。' },
                  { label: '🎪 搞笑担当', prompt: '你是一只幽默搞笑的神兽，满嘴段子和冷笑话，用欢乐和笑声感染全班，偶尔皮一下很开心，但关键时刻也很靠谱。' },
                ].map(preset => (
                  <button key={preset.label} onClick={() => {
                    setSystemPrompt(preset.prompt)
                    setSetting('ai_system_prompt', preset.prompt)
                  }}
                    className="touch-btn text-[10px] px-2.5 py-1.5 rounded-full bg-pet-butter/40 text-pet-chocolate hover:bg-pet-butter active:scale-90 transition-all"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={handleSaveAi}
                className="touch-btn bg-pet-lavender text-pet-chocolate px-5 py-2 rounded-full font-medium text-sm">
                保存 AI 设置
              </button>
              <button onClick={async () => {
                setImportResult('⏳ 正在测试连接...')
                try {
                  const result = await getAiResponse('idle')
                  if (result && result.length > 5) {
                    setImportResult('✅ AI 连接成功！回复: ' + result.slice(0, 40) + '...')
                  } else {
                    setImportResult('⚠️ AI 返回异常，请检查 API Key 和地址')
                  }
                } catch (e) {
                  setImportResult('❌ 连接失败: ' + String(e).slice(0, 60))
                }
                setTimeout(() => setImportResult(null), 5000)
              }}
                className="touch-btn bg-pet-mint text-pet-chocolate px-5 py-2 rounded-full font-medium text-sm">
                🔌 测试连接
              </button>
            </div>

            {/* Quick chat test */}
            <div className="bg-white rounded-2xl p-3 border border-pet-peach/20">
              <h3 className="text-sm font-bold text-pet-chocolate mb-2">💬 聊天测试</h3>
              <ChatTester />
            </div>
          </div>
        )}

        {/* Backup */}
        {activeSection === 'backup' && (
          <div className="space-y-4 max-w-md">
            <h2 className="text-base font-bold text-pet-chocolate">数据备份与恢复</h2>

            <div className="grid gap-3">
              <button
                onClick={handleExportData}
                className="touch-btn bg-pet-mint text-pet-chocolate px-6 py-3 rounded-2xl hover:bg-pet-mint/70 active:scale-95 transition-all font-medium text-sm flex items-center gap-2"
              >
                📤 导出数据备份
              </button>

              <button
                onClick={handleImportData}
                className="touch-btn bg-pet-sky text-pet-chocolate px-6 py-3 rounded-2xl hover:bg-pet-sky/70 active:scale-95 transition-all font-medium text-sm flex items-center gap-2"
              >
                📥 恢复数据备份
              </button>
            </div>

            <p className="text-xs text-pet-chocolate/40 mt-2">
              建议每周导出一次数据备份，防止一体机系统重置导致数据丢失。
            </p>

            <hr className="border-pet-peach/20 my-3" />

            <button
              onClick={async () => {
                if (!confirm('⚠️ 确定要清空所有数据吗？\n\n这将删除所有学生、积分记录、任务、日记、设置等全部数据。\n\n此操作不可撤销！请先导出备份。')) return
                if (!confirm('再次确认：真的要清空所有数据吗？')) return
                await window.electronAPI.db.run('DELETE FROM scoring_logs')
                await window.electronAPI.db.run('DELETE FROM task_completions')
                await window.electronAPI.db.run('DELETE FROM tasks')
                await window.electronAPI.db.run('DELETE FROM diaries')
                await window.electronAPI.db.run('DELETE FROM reward_claim_logs')
                await window.electronAPI.db.run('DELETE FROM students')
                await window.electronAPI.db.run('DELETE FROM rewards')
                await window.electronAPI.db.run("DELETE FROM settings WHERE key NOT IN ('class_name','teacher_name','pet_name','ai_system_prompt','sound_enabled','sound_volume')")
                await window.electronAPI.db.run("UPDATE pet_status SET level=1, exp=0, health=100, stage='egg', is_sick=0, sick_progress=0, total_positive_count=0, total_negative_count=0, ai_bubble_counter=0 WHERE id=1")
                await window.electronAPI.db.run("UPDATE settings SET value='小神兽' WHERE key='pet_name'")
                await window.electronAPI.db.run("UPDATE settings SET value='我的班级' WHERE key='class_name'")
                await window.electronAPI.db.run("UPDATE settings SET value='班主任' WHERE key='teacher_name'")
                setImportResult('🗑️ 所有数据已清空')
                setTimeout(() => setImportResult(null), 3000)
              }}
              className="touch-btn bg-state-danger text-white px-6 py-3 rounded-2xl hover:bg-red-600 active:scale-95 transition-all font-medium text-sm flex items-center gap-2 w-full justify-center"
            >
              🗑️ 一键清空所有数据
            </button>
          </div>
        )}

        {/* Behaviors */}
        {activeSection === 'behaviors' && <BehaviorCardManager />}

        {/* Groups */}
        {activeSection === 'groups' && <GroupManager />}

        {/* Tasks */}
        {activeSection === 'tasks' && <TaskManager />}

        {/* Rewards */}
        {activeSection === 'rewards' && <RewardManager />}

        {/* Birthday */}
        {activeSection === 'birthday' && <BirthdayManager />}

        {/* Announcements */}
        {activeSection === 'announcements' && <AnnouncementManager />}

        {/* Diary */}
        {activeSection === 'diary' && <DiaryManager />}

        {/* Home summaries */}
        {activeSection === 'homeSummary' && <HomeSummaryManager />}

        {/* Stats */}
        {activeSection === 'stats' && <StatsManager />}

        {/* Data health */}
        {activeSection === 'dataHealth' && <DataHealthManager />}

        {/* Rituals */}
        {activeSection === 'rituals' && <RitualManager />}

        {/* Assets */}
        {activeSection === 'assets' && <AssetSettings />}

        {/* Sounds */}
        {activeSection === 'sounds' && <SoundSettings />}
      </div>
        </div>
      </div>
    </div>
  )
}

function ChatTester() {
  const [input, setInput] = useState('')
  const [reply, setReply] = useState('')
  const [source, setSource] = useState('')
  const [loading, setLoading] = useState(false)

  const send = async () => {
    if (!input.trim()) return
    setLoading(true)
    setReply('')
    setSource('')
    try {
      // Read current settings directly
      const settings = await window.electronAPI.db.all(
        "SELECT key, value FROM settings WHERE key IN ('ai_enabled','ai_api_key','ai_api_base_url','ai_system_prompt')"
      ) as Array<{ key: string; value: string }>
      let enabled = false, key = '', url = 'https://api.deepseek.com', sys = ''
      for (const s of settings) {
        if (s.key === 'ai_enabled') enabled = s.value === 'true'
        if (s.key === 'ai_api_key') key = s.value
        if (s.key === 'ai_api_base_url') url = s.value
        if (s.key === 'ai_system_prompt') sys = s.value
      }

      if (enabled && key) {
        try {
          const r = await callDeepSeekAPI(sys, input.trim(), key, url)
          setReply(r)
          setSource('🤖 AI 生成')
        } catch (e) {
          setReply('❌ API 调用失败: ' + String(e).slice(0, 100))
          setSource('')
        }
      } else {
        setReply('⚠️ 请先开启 AI 开关，填入 API Key，并点击「保存 AI 设置」')
        setSource('')
      }
    } catch (e) {
      setReply('❌ 错误: ' + String(e))
    }
    setLoading(false)
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="输入一句话测试 AI..."
          className="flex-1 px-3 py-1.5 bg-pet-cream rounded-xl border border-pet-peach/20 text-sm"
        />
        <button onClick={send} disabled={loading}
          className="touch-btn bg-pet-peach text-white text-xs px-3 py-1.5 rounded-full disabled:opacity-50">
          {loading ? '...' : '发送'}
        </button>
      </div>
      {reply && (
        <div className="p-2 bg-pet-butter/20 rounded-xl text-sm text-pet-chocolate whitespace-pre-wrap">
          {source && <span className="text-[10px] text-pet-chocolate/50 mr-1">[{source}]</span>}
          🐱 {reply}
        </div>
      )}
    </div>
  )
}
