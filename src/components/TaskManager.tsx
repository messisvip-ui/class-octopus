import { useEffect, useState } from 'react'
import type { Task } from '../types'
import Modal from './Modal'

const CATEGORIES = [
  { key: 'homework', label: '📝 作业', icon: '📝' },
  { key: 'clean', label: '🧹 卫生', icon: '🧹' },
  { key: 'discipline', label: '⚖️ 纪律', icon: '⚖️' },
  { key: 'exercise', label: '💪 锻炼', icon: '💪' },
  { key: 'reading', label: '📖 阅读', icon: '📖' },
  { key: 'other', label: '📌 其他', icon: '📌' },
]

export default function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formCategory, setFormCategory] = useState('homework')
  const [formPoints, setFormPoints] = useState(3)

  useEffect(() => { loadTasks() }, [])

  const loadTasks = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM tasks ORDER BY created_at DESC'
    )
    setTasks(data as Task[])
  }

  const handlePublish = async () => {
    if (!formTitle.trim()) return
    await window.electronAPI.db.run(
      'INSERT INTO tasks (title, description, category, points) VALUES (?, ?, ?, ?)',
      [formTitle.trim(), formDesc.trim(), formCategory, formPoints]
    )
    setShowForm(false)
    setFormTitle('')
    setFormDesc('')
    setMessage('✅ 任务已发布')
    loadTasks()
    setTimeout(() => setMessage(null), 2000)
  }

  const handleDelete = async (id: number) => {
    await window.electronAPI.db.run('DELETE FROM tasks WHERE id = ?', [id])
    await window.electronAPI.db.run('DELETE FROM task_completions WHERE task_id = ?', [id])
    loadTasks()
  }

  const handleToggle = async (task: Task) => {
    await window.electronAPI.db.run('UPDATE tasks SET is_active = ? WHERE id = ?',
      [task.is_active === 1 ? 0 : 1, task.id])
    loadTasks()
  }

  const getCatLabel = (key: string) => CATEGORIES.find(c => c.key === key)?.label || key

  return (
    <div className="space-y-4 max-w-lg">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-pet-chocolate">任务管理</h2>
        <button onClick={() => setShowForm(true)}
          className="touch-btn bg-pet-mint text-pet-chocolate text-xs px-3 py-1.5 rounded-full">＋ 发布任务</button>
      </div>

      {message && (
        <div className="p-2 bg-pet-mint/30 rounded-xl text-xs text-pet-chocolate animate-fade-in-up">{message}</div>
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="发布新任务">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-pet-chocolate/60">任务名称</label>
            <input value={formTitle} onChange={e => setFormTitle(e.target.value)}
              placeholder="如：完成语文练习册第5课"
              className="w-full px-3 py-2 bg-pet-cream rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-xs text-pet-chocolate/60">分类</label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {CATEGORIES.map(c => (
                <button key={c.key} onClick={() => setFormCategory(c.key)}
                  className={`touch-btn text-xs px-2.5 py-1.5 rounded-full ${formCategory === c.key ? 'bg-pet-peach text-white' : 'bg-pet-cream'}`}>
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-pet-chocolate/60">奖励分值</label>
            <input type="number" value={formPoints}
              onChange={e => setFormPoints(Number(e.target.value))}
              className="w-full px-3 py-2 bg-pet-cream rounded-xl text-sm" />
          </div>
          <button onClick={handlePublish}
            className="touch-btn bg-pet-peach text-white w-full py-2.5 rounded-full font-medium">
            📢 发布任务
          </button>
        </div>
      </Modal>

      <div className="space-y-2 max-h-[400px] overflow-y-auto touch-scroll">
        {tasks.map(task => (
          <div key={task.id}
            className={`flex items-center gap-3 px-3 py-2.5 bg-white rounded-xl border border-pet-peach/20 ${!task.is_active ? 'opacity-40' : ''}`}>
            <span className="text-lg">{CATEGORIES.find(c => c.key === task.category)?.icon || '📌'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-pet-chocolate truncate">{task.title}</p>
              <p className="text-[10px] text-pet-chocolate/40">{getCatLabel(task.category)} · +{task.points}分</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => handleToggle(task)}
                className="text-[10px] touch-btn px-2 py-1 rounded-full bg-pet-cream">
                {task.is_active ? '下线' : '上线'}
              </button>
              <button onClick={() => handleDelete(task.id)}
                className="text-[10px] touch-btn px-2 py-1 rounded-full bg-state-danger/10 text-state-danger">删除</button>
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="text-center py-8 text-pet-chocolate/30 text-sm">暂无任务，点击上方按钮发布</div>
        )}
      </div>
    </div>
  )
}
