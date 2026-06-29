import { useEffect, useMemo, useState } from 'react'
import { useStudentStore } from '../stores/studentStore'

export default function GroupManager() {
  const students = useStudentStore(s => s.students)
  const loadStudents = useStudentStore(s => s.loadStudents)
  const [pasteText, setPasteText] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  const groups = useMemo(() => {
    const map = new Map<string, number>()
    for (const student of students) {
      const key = student.group_name || '未分组'
      map.set(key, (map.get(key) || 0) + 1)
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'zh-CN'))
  }, [students])

  const showMessage = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage(''), 2600)
  }

  const importGroups = async () => {
    if (!pasteText.trim()) {
      showMessage('请先粘贴小组数据')
      return
    }
    let updated = 0
    let failed = 0
    const rows = pasteText.split(/\r?\n/).map(row => row.trim()).filter(Boolean)
    for (const row of rows) {
      const cols = row.split(/\t|,|，|\s+/).map(col => col.trim()).filter(Boolean)
      if (cols.length < 2) {
        failed++
        continue
      }
      const groupName = cols[cols.length - 1]
      const first = cols[0]
      const second = cols[1]
      const matched = students.find(s => s.student_id === first)
        || students.find(s => s.name === first)
        || students.find(s => s.name === second)
      if (!matched || !groupName) {
        failed++
        continue
      }
      await window.electronAPI.db.run(
        'UPDATE students SET group_name = ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?',
        [groupName, matched.id]
      )
      updated++
    }
    setPasteText('')
    await loadStudents()
    showMessage(`已更新 ${updated} 人的小组${failed ? `，${failed} 行未识别` : ''}`)
  }

  const clearGroups = async () => {
    if (!confirm('确定清空所有学生的小组信息吗？')) return
    await window.electronAPI.db.run("UPDATE students SET group_name = ''")
    await loadStudents()
    showMessage('已清空小组信息')
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">小组管理</h2>
        <p className="mt-1 text-sm text-pet-ink/55">给学生设置小组后，主界面可一键选择整组。</p>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink">{message}</div>
      )}

      <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="workspace-panel p-4">
          <h3 className="mb-2 text-base font-bold text-pet-ink">批量导入小组</h3>
          <p className="mb-3 text-sm text-pet-ink/55">支持粘贴：学号 + 姓名 + 小组，或姓名 + 小组。</p>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            placeholder={'示例：\n2026001\t张一诺\t第一组\n李明轩\t第二组'}
            className="h-52 w-full resize-none rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={importGroups} className="touch-btn bg-pet-ink px-5 py-2.5 text-sm font-bold text-white">导入小组</button>
            <button onClick={clearGroups} className="touch-btn bg-state-danger/10 px-5 py-2.5 text-sm font-bold text-state-danger">清空小组</button>
          </div>
        </div>

        <div className="workspace-panel p-4">
          <h3 className="mb-3 text-base font-bold text-pet-ink">小组概览</h3>
          <div className="space-y-2">
            {groups.map(([group, count]) => (
              <div key={group} className="flex items-center justify-between rounded-[8px] bg-white px-3 py-2">
                <span className="font-bold text-pet-ink">{group}</span>
                <span className="text-sm font-black text-pet-sage">{count} 人</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
