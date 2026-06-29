import { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { useStudentStore } from '../stores/studentStore'
import type { Student } from '../types'

function normalizeBirthday(raw: string): string | null {
  const text = raw.trim().replace(/[年月.]/g, '-').replace('日', '')
  const full = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (full) {
    const month = full[2].padStart(2, '0')
    const day = full[3].padStart(2, '0')
    return `${full[1]}-${month}-${day}`
  }
  const short = text.match(/^(\d{1,2})-(\d{1,2})$/)
  if (short) {
    return `${short[1].padStart(2, '0')}-${short[2].padStart(2, '0')}`
  }
  return null
}

function birthdayKey(birthday: string | null | undefined) {
  if (!birthday) return ''
  const match = birthday.match(/(\d{2})-(\d{2})$/)
  return match ? `${match[1]}-${match[2]}` : ''
}

export default function BirthdayManager() {
  const students = useStudentStore(s => s.students)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const setSetting = useSettingsStore(s => s.setSetting)
  const settings = useSettingsStore(s => s.settings)
  const [pasteText, setPasteText] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  const showMessage = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage(''), 3200)
  }

  const importBirthdays = async () => {
    if (!pasteText.trim()) {
      showMessage('请先粘贴生日数据')
      return
    }

    let updated = 0
    const errors: string[] = []
    const rows = pasteText.split(/\r?\n/).map(row => row.trim()).filter(Boolean)

    for (const row of rows) {
      const cols = row.split(/\t|,|，|\s+/).map(col => col.trim()).filter(Boolean)
      if (cols.length < 2) {
        errors.push(row)
        continue
      }

      const birthday = normalizeBirthday(cols[cols.length - 1])
      if (!birthday) {
        errors.push(row)
        continue
      }

      const first = cols[0]
      const second = cols[1]
      const matched = students.find(s => s.student_id === first)
        || students.find(s => s.name === first)
        || students.find(s => s.student_id === first && s.name === second)
        || students.find(s => s.name === second)

      if (!matched) {
        errors.push(row)
        continue
      }

      await window.electronAPI.db.run(
        'UPDATE students SET birthday = ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?',
        [birthday, matched.id]
      )
      updated++
    }

    await loadStudents()
    setPasteText('')
    showMessage(`已导入 ${updated} 个生日${errors.length ? `，${errors.length} 行未识别` : ''}`)
  }

  const todayKey = new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }).replace('/', '-')
  const todayStudents = students.filter(s => birthdayKey(s.birthday) === todayKey)
  const birthdayStudents = students.filter(s => s.birthday)

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">学生生日祝福</h2>
        <p className="mt-1 text-sm text-pet-ink/55">
          批量导入生日后，班宠会在生日当天播放满屏祝福弹幕。
        </p>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink">
          {message}
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="workspace-panel p-4">
          <h3 className="mb-2 text-base font-bold text-pet-ink">批量导入</h3>
          <p className="mb-3 text-sm text-pet-ink/55">
            支持从 Excel 粘贴：学号 + 姓名 + 生日，或姓名 + 生日。生日可写 2016-09-01 或 09-01。
          </p>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            placeholder={'示例：\n2026001\t张一诺\t2016-09-01\n李明轩\t10-12'}
            className="h-48 w-full resize-none rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={importBirthdays}
              className="touch-btn bg-pet-ink px-5 py-2.5 text-sm font-bold text-white"
            >
              导入生日
            </button>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('play-birthday-blessing'))}
              className="touch-btn bg-pet-butter px-5 py-2.5 text-sm font-bold text-pet-ink"
            >
              立即播放今天祝福
            </button>
          </div>
        </div>

        <div className="workspace-panel p-4">
          <h3 className="mb-3 text-base font-bold text-pet-ink">播放设置</h3>
          <label className="mb-2 flex items-center justify-between gap-3 rounded-[8px] bg-white px-3 py-2">
            <span className="text-sm font-bold text-pet-ink">启用生日祝福</span>
            <button
              onClick={() => setSetting('birthday_blessing_enabled', settings['birthday_blessing_enabled'] === 'false' ? 'true' : 'false')}
              className={`h-7 w-14 rounded-full p-1 transition ${settings['birthday_blessing_enabled'] === 'false' ? 'bg-pet-line' : 'bg-pet-mint'}`}
            >
              <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${settings['birthday_blessing_enabled'] === 'false' ? '' : 'translate-x-7'}`} />
            </button>
          </label>

          <label className="mb-2 block text-xs font-semibold text-pet-ink/55">播放方式</label>
          <div className="mb-3 grid grid-cols-2 gap-2">
            {[
              ['random', '随机播放'],
              ['scheduled', '定时播放'],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setSetting('birthday_blessing_mode', value)}
                className={`min-h-[44px] rounded-[8px] text-sm font-bold ${
                  (settings['birthday_blessing_mode'] || 'random') === value
                    ? 'bg-pet-ink text-white'
                    : 'bg-white text-pet-ink/65'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="mb-1 block text-xs font-semibold text-pet-ink/55">定时播放时间</label>
          <input
            type="time"
            value={settings['birthday_blessing_time'] || '08:00'}
            onChange={e => setSetting('birthday_blessing_time', e.target.value)}
            className="mb-3 w-full rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm text-pet-ink"
          />

          <label className="mb-1 block text-xs font-semibold text-pet-ink/55">祝福文案</label>
          <textarea
            value={settings['birthday_blessing_template'] || ''}
            onChange={e => setSetting('birthday_blessing_template', e.target.value)}
            placeholder="祝{name}同学生日快乐！"
            className="h-24 w-full resize-none rounded-[8px] border border-pet-line bg-white px-3 py-2 text-sm text-pet-ink"
          />
        </div>
      </section>

      <section className="workspace-panel p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-pet-ink">生日概览</h3>
          <span className="text-sm font-bold text-pet-sage">已录入 {birthdayStudents.length} 人</span>
        </div>
        <div className="mb-3 rounded-[8px] bg-pet-butter/35 px-3 py-2 text-sm font-bold text-pet-ink">
          今日小寿星：{todayStudents.length ? todayStudents.map(s => s.name).join('、') : '暂无'}
        </div>
        <div className="grid max-h-72 gap-2 overflow-y-auto touch-scroll sm:grid-cols-2 lg:grid-cols-3">
          {birthdayStudents.map((student: Student) => (
            <div key={student.id} className="flex items-center justify-between rounded-[8px] border border-pet-line bg-white px-3 py-2">
              <span className="font-bold text-pet-ink">{student.name}</span>
              <span className="text-sm font-semibold text-pet-ink/55">{student.birthday}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
