import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'

interface DraggablePanelProps {
  title: string
  icon: string
  buttonLabel: string
  buttonClass?: string
  children: React.ReactNode
  badge?: string
  onOpen?: () => void
}

export default function DraggablePanel({ title, icon, buttonLabel, buttonClass, children, badge, onOpen }: DraggablePanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const offset = useRef({ x: 0, y: 0 })

  // Reset position when opening — removed: remember last position
  useEffect(() => {
    // Keep last position; don't reset
  }, [isOpen])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    // Only drag from header, not buttons
    if ((e.target as HTMLElement).closest('button')) return
    dragging.current = true
    const panel = panelRef.current
    if (!panel) return

    const rect = panel.getBoundingClientRect()
    offset.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
    panel.style.cursor = 'grabbing'
    e.preventDefault()
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const onMove = (e: MouseEvent) => {
      if (!dragging.current || !panelRef.current) return
      const panel = panelRef.current
      const x = e.clientX - offset.current.x
      const y = e.clientY - offset.current.y

      // Clamp to viewport
      const maxX = window.innerWidth - panel.offsetWidth
      const maxY = window.innerHeight - panel.offsetHeight
      panel.style.left = `${Math.max(0, Math.min(x, maxX))}px`
      panel.style.top = `${Math.max(0, Math.min(y, maxY))}px`
      panel.style.transform = 'none'
    }

    const onUp = () => {
      dragging.current = false
      if (panelRef.current) panelRef.current.style.cursor = ''
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isOpen])

  const panel = isOpen ? createPortal(
    <div className="fixed inset-0 z-[9999]" onClick={() => setIsOpen(false)}>
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" />

      <div
        ref={panelRef}
        className="absolute overflow-hidden bg-white shadow-float animate-pop"
        style={{
          left: '50%',
          top: '12%',
          transform: 'translateX(-50%)',
          width: isCollapsed ? 'auto' : '460px',
          maxHeight: isCollapsed ? 'auto' : '76vh',
          maxWidth: '95vw',
          borderRadius: 8,
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="flex cursor-grab select-none items-center justify-between border-b border-pet-line/80 bg-pet-paper px-4 py-3"
          onMouseDown={onMouseDown}
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">{icon}</span>
            <h2 className="font-display text-base font-bold text-pet-ink">{title}</h2>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="touch-btn h-9 min-h-0 w-9 min-w-0 bg-white p-0 text-sm text-pet-ink shadow-card"
              title={isCollapsed ? '展开' : '折叠'}
            >
              {isCollapsed ? '□' : '−'}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="touch-btn h-9 min-h-0 w-9 min-w-0 bg-pet-ink p-0 text-sm font-bold text-white shadow-card"
              title="关闭"
            >
              ✕
            </button>
          </div>
        </div>

        {!isCollapsed && (
          <div className="max-h-[66vh] overflow-y-auto bg-white touch-scroll">
            {children}
          </div>
        )}
      </div>
    </div>,
    document.body
  ) : null

  return (
    <>
      <button
        onClick={() => { setIsOpen(true); setIsCollapsed(false); onOpen?.() }}
        className={`touch-btn text-sm px-3 py-1.5 rounded-full font-medium ${buttonClass || 'bg-pet-peach/20 text-pet-chocolate'}`}
      >
        {buttonLabel}
        {badge && <span className="ml-1 text-[10px] opacity-70">{badge}</span>}
      </button>
      {panel}
    </>
  )
}
