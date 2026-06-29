import { useEffect, useMemo, useState } from 'react'
import { usePetStore } from '../stores/petStore'
import type { Reward } from '../types'

interface RewardClaimLog {
  id: number
  reward_id: number
  reward_name: string
  claimed_at: string
  note: string
}

export default function RewardManager() {
  const status = usePetStore(s => s.status)
  const loadPetStatus = usePetStore(s => s.loadPetStatus)
  const loadRewardsStore = usePetStore(s => s.loadRewards)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [requiredLevel, setRequiredLevel] = useState(5)
  const [message, setMessage] = useState('')
  const [claimLogs, setClaimLogs] = useState<RewardClaimLog[]>([])

  const loadRewards = async () => {
    const data = await window.electronAPI.db.all(
      'SELECT * FROM rewards ORDER BY required_level, id'
    ) as Reward[]
    setRewards(data)
    const logs = await window.electronAPI.db.all(
      'SELECT * FROM reward_claim_logs ORDER BY claimed_at DESC, id DESC LIMIT 30'
    ) as RewardClaimLog[]
    setClaimLogs(logs)
    loadRewardsStore()
  }

  useEffect(() => {
    loadPetStatus()
    loadRewards()
  }, [])

  const showMessage = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage(''), 2200)
  }

  const currentLevel = status?.level ?? 1
  const availableCount = useMemo(
    () => rewards.filter(r => r.is_unlocked && !r.is_claimed).length,
    [rewards]
  )

  const addReward = async () => {
    if (!name.trim()) {
      showMessage('请填写奖励名称')
      return
    }
    await window.electronAPI.db.run(
      `INSERT INTO rewards (name, description, required_level, is_unlocked, unlock_date)
       VALUES (?, ?, ?, CASE WHEN ? >= ? THEN 1 ELSE 0 END,
       CASE WHEN ? >= ? THEN datetime('now', 'localtime') ELSE NULL END)`,
      [name.trim(), description.trim(), requiredLevel, currentLevel, requiredLevel, currentLevel, requiredLevel]
    )
    setName('')
    setDescription('')
    setRequiredLevel(5)
    showMessage('奖励已添加')
    loadRewards()
  }

  const markClaimed = async (reward: Reward, claimed: boolean) => {
    if (claimed) {
      const noteInput = prompt(`记录「${reward.name}」的发放备注，可留空：`)
      if (noteInput === null) return
      const note = noteInput
      await window.electronAPI.db.run(
        `UPDATE rewards
         SET is_claimed = 1,
             claimed_at = datetime('now', 'localtime'),
             claim_note = ?
         WHERE id = ?`,
        [note.trim(), reward.id]
      )
      await window.electronAPI.db.run(
        `INSERT INTO reward_claim_logs (reward_id, reward_name, note)
         VALUES (?, ?, ?)`,
        [reward.id, reward.name, note.trim()]
      )
      window.dispatchEvent(new CustomEvent('play-ceremony', {
        detail: {
          type: 'reward',
          title: '全班奖励已兑换',
          subtitle: reward.name,
        },
      }))
      showMessage('奖励发放已记录')
      loadRewards()
      return
    }

    if (!confirm(`将「${reward.name}」恢复为可兑换状态吗？历史发放记录会保留。`)) return
    await window.electronAPI.db.run(
      "UPDATE rewards SET is_claimed = 0, claimed_at = NULL, claim_note = '' WHERE id = ?",
      [reward.id]
    )
    showMessage('已恢复为可兑换')
    loadRewards()
  }

  const deleteReward = async (reward: Reward) => {
    if (!confirm(`确定删除奖励「${reward.name}」吗？`)) return
    await window.electronAPI.db.run('DELETE FROM rewards WHERE id = ?', [reward.id])
    loadRewards()
  }

  const syncUnlocked = async () => {
    await window.electronAPI.db.run(
      `UPDATE rewards
       SET is_unlocked = 1,
           unlock_date = COALESCE(unlock_date, datetime('now', 'localtime'))
       WHERE required_level <= ?`,
      [currentLevel]
    )
    showMessage('已按当前等级刷新可兑换奖励')
    loadRewards()
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-pet-ink">全班奖励设置</h2>
          <p className="mt-1 text-sm text-pet-ink/55">
            设置达到指定等级后可兑换的班级奖励，当前班宠 Lv.{currentLevel}。
          </p>
        </div>
        <button
          onClick={syncUnlocked}
          className="touch-btn bg-pet-mint/35 px-4 py-2 text-sm font-bold text-pet-ink"
        >
          刷新解锁
        </button>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink">
          {message}
        </div>
      )}

      <section className="workspace-panel p-4">
        <h3 className="mb-3 text-base font-bold text-pet-ink">新增奖励</h3>
        <div className="grid gap-3 lg:grid-cols-[1fr_120px]">
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="例如：周五电影下午、十分钟自由活动"
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          />
          <input
            type="number"
            min={1}
            value={requiredLevel}
            onChange={e => setRequiredLevel(Math.max(1, Number(e.target.value) || 1))}
            className="rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
          />
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="奖励说明，可留空"
            className="min-h-[86px] rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40 lg:col-span-2"
          />
        </div>
        <button
          onClick={addReward}
          className="touch-btn mt-3 bg-pet-ink px-5 py-2.5 text-sm font-bold text-white"
        >
          添加奖励
        </button>
      </section>

      <section className="grid gap-3 xl:grid-cols-2">
        {rewards.map(reward => {
          const unlocked = Boolean(reward.is_unlocked) || currentLevel >= reward.required_level
          const claimed = Boolean(reward.is_claimed)
          return (
            <div key={reward.id} className="workspace-panel p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-pet-ink">{reward.name}</h3>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      claimed ? 'bg-pet-line text-pet-ink/55'
                        : unlocked ? 'bg-pet-butter text-pet-ink'
                          : 'bg-white text-pet-ink/45'
                    }`}>
                      {claimed ? '已发放' : unlocked ? '可兑换' : `Lv.${reward.required_level}`}
                    </span>
                  </div>
                  {reward.description && (
                    <p className="mt-1 text-sm leading-relaxed text-pet-ink/60">{reward.description}</p>
                  )}
                  {claimed && (
                    <div className="mt-3 rounded-[8px] bg-white px-3 py-2 text-xs font-semibold text-pet-ink/55">
                      {reward.claimed_at ? `发放时间：${reward.claimed_at}` : '已发放'}
                      {reward.claim_note ? ` · 备注：${reward.claim_note}` : ''}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right text-xs font-semibold text-pet-ink/45">
                  等级 {reward.required_level}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {unlocked && (
                  <button
                    onClick={() => markClaimed(reward, !claimed)}
                    className={`touch-btn min-h-[42px] px-4 py-2 text-sm font-bold ${
                      claimed ? 'bg-white text-pet-ink' : 'bg-pet-coral text-white'
                    }`}
                  >
                    {claimed ? '恢复可兑换' : '标记已发放'}
                  </button>
                )}
                <button
                  onClick={() => deleteReward(reward)}
                  className="touch-btn min-h-[42px] bg-state-danger/10 px-4 py-2 text-sm font-bold text-state-danger"
                >
                  删除
                </button>
              </div>
            </div>
          )
        })}
      </section>

      {availableCount > 0 && (
        <div className="rounded-[8px] bg-pet-butter/35 px-4 py-3 text-sm font-bold text-pet-ink">
          当前有 {availableCount} 个全班奖励可兑换。
        </div>
      )}

      <section className="workspace-panel p-4">
        <h3 className="mb-3 text-base font-bold text-pet-ink">兑换历史</h3>
        {claimLogs.length === 0 ? (
          <p className="text-sm text-pet-ink/50">还没有奖励发放记录。</p>
        ) : (
          <div className="space-y-2">
            {claimLogs.map(log => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-white px-3 py-2">
                <div>
                  <div className="font-bold text-pet-ink">{log.reward_name}</div>
                  {log.note && <div className="mt-0.5 text-xs text-pet-ink/52">{log.note}</div>}
                </div>
                <div className="text-xs font-bold text-pet-ink/45">{log.claimed_at}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
