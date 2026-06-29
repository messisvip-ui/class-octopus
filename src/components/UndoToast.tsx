import { useEffect, useMemo, useState } from 'react'
import { useUndoStore } from '../stores/undoStore'

export default function UndoToast() {
  const lastAction = useUndoStore(s => s.lastAction)
  const undoLastAction = useUndoStore(s => s.undoLastAction)
  const clearLastAction = useUndoStore(s => s.clearLastAction)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!lastAction) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [lastAction])

  useEffect(() => {
    if (!lastAction) return
    const timer = window.setTimeout(() => {
      clearLastAction()
      window.dispatchEvent(new CustomEvent('class-data-refresh', { detail: { reason: 'undo-expired' } }))
    }, Math.max(0, lastAction.expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [lastAction, clearLastAction])

  const secondsLeft = useMemo(() => {
    if (!lastAction) return 0
    return Math.max(0, Math.ceil((lastAction.expiresAt - now) / 1000))
  }, [lastAction, now])

  if (!lastAction) return null

  return (
    <div className="fixed bottom-4 left-1/2 z-[8500] flex -translate-x-1/2 items-center gap-3 rounded-[8px] border border-pet-line bg-pet-ink px-4 py-3 text-white shadow-float">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-white/55">最近操作</div>
        <div className="truncate text-sm font-bold">{lastAction.label}</div>
      </div>
      <div className="rounded-full bg-white/12 px-2 py-1 text-xs font-bold">{secondsLeft}s</div>
      <button
        onClick={() => undoLastAction()}
        className="touch-btn min-h-[42px] bg-pet-butter px-4 py-2 text-sm font-bold text-pet-ink"
      >
        撤销
      </button>
    </div>
  )
}
