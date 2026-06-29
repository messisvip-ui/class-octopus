import { useEffect, useState } from 'react'
import type { BehaviorCard } from '../types'
import Modal from './Modal'

const CATEGORIES = [
  { key: 'habits' as const, label: '行为习惯' },
  { key: 'character' as const, label: '品格素养' },
]

const EMOJI_OPTIONS = ['⭐','🌟','💪','📖','🙋','🤝','🛡️','✅','🎁','💕','🔥','✨','🧠','👋','🚶','🧹','🍽️','✍️','🗣️','📝','😤','🗑️','⏰','😶','😔','💔','🤬','👎','🔨','📋','🎒','💧','⚠️','❌','🔄']

export default function BehaviorCardManager() {
  const [cards, setCards] = useState<BehaviorCard[]>([])
  const [editing, setEditing] = useState<BehaviorCard | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  // Form state
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState<'habits' | 'character'>('habits')
  const [formPoints, setFormPoints] = useState(2)
  const [formIcon, setFormIcon] = useState('⭐')

  useEffect(() => { loadCards() }, [])

  const loadCards = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM behavior_cards ORDER BY sort_order'
    )
    setCards(data as BehaviorCard[])
  }

  const openNew = () => {
    setIsNew(true)
    setFormName('')
    setFormCategory('habits')
    setFormPoints(2)
    setFormIcon('⭐')
    setEditing(null)
  }

  const openEdit = (card: BehaviorCard) => {
    setIsNew(false)
    setEditing(card)
    setFormName(card.name)
    setFormCategory(card.category as 'habits' | 'character')
    setFormPoints(card.points)
    setFormIcon(card.icon)
  }

  const handleSave = async () => {
    if (!formName.trim()) return

    const maxOrder = cards.length > 0 ? Math.max(...cards.map(c => c.sort_order)) : 0

    if (isNew) {
      await window.electronAPI.db.run(
        'INSERT INTO behavior_cards (name, category, points, icon, sort_order) VALUES (?, ?, ?, ?, ?)',
        [formName.trim(), formCategory, formPoints, formIcon, maxOrder + 1]
      )
      setMessage('✅ 卡片已添加')
    } else if (editing) {
      await window.electronAPI.db.run(
        'UPDATE behavior_cards SET name=?, category=?, points=?, icon=? WHERE id=?',
        [formName.trim(), formCategory, formPoints, formIcon, editing.id]
      )
      setMessage('✅ 卡片已更新')
    }

    setEditing(null)
    setIsNew(false)
    loadCards()
    setTimeout(() => setMessage(null), 2000)
  }

  const handleDelete = async (card: BehaviorCard) => {
    await window.electronAPI.db.run('DELETE FROM behavior_cards WHERE id=?', [card.id])
    setMessage('🗑️ 卡片已删除')
    loadCards()
    setTimeout(() => setMessage(null), 2000)
  }

  const handleToggleActive = async (card: BehaviorCard) => {
    const newActive = card.is_active ? 0 : 1
    await window.electronAPI.db.run('UPDATE behavior_cards SET is_active=? WHERE id=?', [newActive, card.id])
    loadCards()
  }

  const showForm = isNew || editing !== null

  return (
    <div className="space-y-4 max-w-lg">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-pet-chocolate">行为卡片管理</h2>
        <button
          onClick={openNew}
          className="touch-btn bg-pet-mint text-pet-chocolate text-xs px-3 py-1.5 rounded-full"
        >
          ＋ 添加卡片
        </button>
      </div>

      {message && (
        <div className="p-2 bg-pet-mint/30 rounded-xl text-xs text-pet-chocolate animate-fade-in-up">
          {message}
        </div>
      )}

      {/* Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setEditing(null); setIsNew(false) }} title={isNew ? '添加行为卡片' : '编辑行为卡片'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-pet-chocolate/60">名称</label>
            <input value={formName} onChange={e => setFormName(e.target.value)}
              className="w-full px-3 py-2 bg-pet-cream rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-xs text-pet-chocolate/60">分类</label>
            <div className="flex gap-2 mt-1">
              {CATEGORIES.map(c => (
                <button key={c.key} onClick={() => setFormCategory(c.key)}
                  className={`touch-btn text-xs px-3 py-1.5 rounded-full ${formCategory === c.key ? 'bg-pet-peach text-white' : 'bg-pet-cream'}`}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-pet-chocolate/60">分值（正=加分, 负=扣分）</label>
            <input type="number" value={formPoints}
              onChange={e => setFormPoints(Number(e.target.value))}
              className="w-full px-3 py-2 bg-pet-cream rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-xs text-pet-chocolate/60">图标</label>
            <div className="flex flex-wrap gap-1 mt-1">
              {EMOJI_OPTIONS.map(emoji => (
                <button key={emoji} onClick={() => setFormIcon(emoji)}
                  className={`w-9 h-9 text-lg rounded-lg ${formIcon === emoji ? 'bg-pet-peach/30 ring-2 ring-pet-coral' : 'bg-pet-cream'}`}>
                  {emoji}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleSave}
            className="touch-btn bg-pet-peach text-white w-full py-2 rounded-full font-medium">
            {isNew ? '添加' : '保存'}
          </button>
        </div>
      </Modal>

      {/* Card list */}
      <div className="space-y-1.5 max-h-[400px] overflow-y-auto touch-scroll">
        {['habits', 'character'].map(cat => {
          const catCards = cards.filter(c => c.category === cat)
          if (catCards.length === 0) return null
          const catLabel = cat === 'habits' ? '行为习惯' : '品格素养'
          return (
            <div key={cat}>
              <p className="text-[10px] text-pet-chocolate/50 px-1 py-1 uppercase tracking-wider">{catLabel}</p>
              {catCards.map(card => (
                <div key={card.id}
                  className={`flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-pet-peach/20 mb-1 ${!card.is_active ? 'opacity-40' : ''}`}>
                  <span className="text-lg">{card.icon}</span>
                  <span className="flex-1 text-sm text-pet-chocolate font-medium">{card.name}</span>
                  <span className={`text-xs font-bold ${card.points > 0 ? 'text-state-success' : 'text-state-danger'}`}>
                    {card.points > 0 ? '+' : ''}{card.points}
                  </span>
                  <button onClick={() => handleToggleActive(card)}
                    className="text-[10px] touch-btn px-2 py-1 rounded-full bg-pet-cream">
                    {card.is_active ? '隐藏' : '显示'}
                  </button>
                  <button onClick={() => openEdit(card)}
                    className="text-[10px] touch-btn px-2 py-1 rounded-full bg-pet-sky/30">编辑</button>
                  <button onClick={() => handleDelete(card)}
                    className="text-[10px] touch-btn px-2 py-1 rounded-full bg-state-danger/10 text-state-danger">删除</button>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
