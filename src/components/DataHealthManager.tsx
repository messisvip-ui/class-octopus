import { useEffect, useMemo, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { useStudentStore } from '../stores/studentStore'

interface CountRow {
  count: number
}

function daysSince(dateText: string) {
  if (!dateText) return null
  const date = new Date(`${dateText}T00:00:00`)
  if (Number.isNaN(date.getTime())) return null
  return Math.floor((Date.now() - date.getTime()) / 86400000)
}

export default function DataHealthManager() {
  const students = useStudentStore(s => s.students)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const settings = useSettingsStore(s => s.settings)
  const setSetting = useSettingsStore(s => s.setSetting)
  const loadSettings = useSettingsStore(s => s.loadSettings)

  const [recordCount, setRecordCount] = useState(0)
  const [activeDays, setActiveDays] = useState(0)
  const [negativeCount, setNegativeCount] = useState(0)
  const [message, setMessage] = useState('')

  const load = async () => {
    await loadStudents()
    await loadSettings()
    const [records] = await window.electronAPI.db.all(
      "SELECT COUNT(*) as count FROM scoring_logs WHERE date(created_at) >= date('now', '-7 days', 'localtime')"
    ) as CountRow[]
    const [days] = await window.electronAPI.db.all(
      "SELECT COUNT(DISTINCT date(created_at)) as count FROM scoring_logs WHERE date(created_at) >= date('now', '-7 days', 'localtime')"
    ) as CountRow[]
    const [negatives] = await window.electronAPI.db.all(
      "SELECT COUNT(*) as count FROM scoring_logs WHERE points < 0 AND date(created_at) >= date('now', '-7 days', 'localtime')"
    ) as CountRow[]
    setRecordCount(Number(records?.count || 0))
    setActiveDays(Number(days?.count || 0))
    setNegativeCount(Number(negatives?.count || 0))
  }

  useEffect(() => {
    load()
  }, [])

  const missingBirthdays = useMemo(
    () => students.filter(s => !s.birthday).length,
    [students]
  )
  const groupedCount = useMemo(
    () => students.filter(s => s.group_name && s.group_name.trim()).length,
    [students]
  )
  const backupDays = daysSince(settings['last_backup_date'] || '')
  const lowHealthProtection = (settings['low_health_protection'] || 'true') === 'true'

  const checks = [
    {
      title: '学生名单',
      value: `${students.length} 人`,
      state: students.length === 39 ? 'good' : students.length > 0 ? 'warn' : 'danger',
      note: students.length === 39 ? '与班级人数匹配' : '当前人数与 39 人目标不一致，可检查是否漏导入或多导入。',
    },
    {
      title: '生日资料',
      value: `${missingBirthdays} 人缺失`,
      state: missingBirthdays === 0 ? 'good' : missingBirthdays <= 8 ? 'warn' : 'danger',
      note: missingBirthdays === 0 ? '生日仪式资料完整' : '补齐生日后，生日弹幕和仪式会更完整。',
    },
    {
      title: '小组覆盖',
      value: `${groupedCount}/${students.length || 0}`,
      state: students.length > 0 && groupedCount === students.length ? 'good' : groupedCount > 0 ? 'warn' : 'danger',
      note: groupedCount === students.length ? '所有学生都有小组' : '建议补齐小组，方便一键选择整组。',
    },
    {
      title: '近 7 天记录',
      value: `${recordCount} 条`,
      state: recordCount > 0 ? 'good' : 'warn',
      note: recordCount > 0 ? `覆盖 ${activeDays} 个有记录的日期` : '连续多天无记录时，可以确认是否漏记或停用了课堂模式。',
    },
    {
      title: '提醒频率',
      value: `${negativeCount} 条`,
      state: negativeCount <= 12 ? 'good' : negativeCount <= 25 ? 'warn' : 'danger',
      note: negativeCount <= 12 ? '提醒量处于克制范围' : '提醒偏多，建议搭配正向修复任务减少扣血压力。',
    },
    {
      title: '备份状态',
      value: backupDays === null ? '未记录' : `${backupDays} 天前`,
      state: backupDays !== null && backupDays <= 7 ? 'good' : 'danger',
      note: backupDays !== null && backupDays <= 7 ? '最近已备份' : '建议每周导出一次，防止一体机重置造成数据丢失。',
    },
  ]

  const stateClass = (state: string) => {
    if (state === 'good') return 'border-state-success/25 bg-state-success/10 text-state-success'
    if (state === 'warn') return 'border-state-warning/25 bg-state-warning/10 text-state-warning'
    return 'border-state-danger/25 bg-state-danger/10 text-state-danger'
  }

  const markBackup = async () => {
    const today = new Date().toISOString().slice(0, 10)
    await setSetting('last_backup_date', today)
    setMessage('已记录今天完成备份')
    setTimeout(() => setMessage(''), 2200)
    load()
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-pet-ink">数据健康检查</h2>
          <p className="mt-1 text-sm text-pet-ink/55">每周快速检查名单、生日、小组、记录频率和备份风险。</p>
        </div>
        <button onClick={load} className="touch-btn bg-white px-4 py-2 text-sm font-bold text-pet-ink shadow-card">
          重新检查
        </button>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink">
          {message}
        </div>
      )}

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {checks.map(check => (
          <div key={check.title} className={`rounded-[8px] border p-4 ${stateClass(check.state)}`}>
            <div className="text-xs font-black opacity-70">{check.title}</div>
            <div className="mt-2 text-2xl font-black text-pet-ink">{check.value}</div>
            <p className="mt-2 text-sm leading-relaxed text-pet-ink/62">{check.note}</p>
          </div>
        ))}
      </section>

      <section className="workspace-panel p-4">
        <h3 className="text-base font-bold text-pet-ink">保护设置</h3>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-white px-4 py-3">
          <div>
            <div className="font-bold text-pet-ink">低健康保护</div>
            <p className="mt-1 text-sm text-pet-ink/55">健康低于 20 时，提醒项会暂缓，鼓励先用正向行为修复。</p>
          </div>
          <button
            onClick={() => setSetting('low_health_protection', String(!lowHealthProtection))}
            className={`touch-btn min-w-[104px] px-4 py-2 text-sm font-bold ${
              lowHealthProtection ? 'bg-pet-mint text-pet-ink' : 'bg-pet-line text-pet-ink/55'
            }`}
          >
            {lowHealthProtection ? '已开启' : '已关闭'}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={markBackup} className="touch-btn bg-pet-ink px-5 py-2.5 text-sm font-bold text-white">
            记录已备份
          </button>
        </div>
      </section>
    </div>
  )
}
