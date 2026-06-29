import { useEffect, useState, useRef, useCallback } from 'react'
import { usePetStore } from '../stores/petStore'
import { playEffect } from '../lib/soundEngine'
import { getAiResponse } from '../lib/aiService'
import LocalMedia from './LocalMedia'
import petEgg from '../assets/pet-egg.png'
import petChild from '../assets/pet-child.png'
import petAdult from '../assets/pet-adult.png'
import type { PetStage } from '../types'

const DEFAULT_PET_ART: Record<PetStage, string> = {
  egg: petEgg,
  child: petChild,
  adult: petAdult,
}

const CLASS_MESSAGES = [
  '认真听讲的小朋友会发光',
  '积极思考，星星会更多',
  '专注值正在上升',
  '悄悄给全班加油',
  '写字姿势也很重要哦',
]

const BREAK_MESSAGES = [
  '下课啦，喝口水吧',
  '眼睛也要休息一下',
  '准备好下节课的书本',
  '和同学轻声聊一聊',
  '活动一下，马上回来',
]

type PetMode = 'class' | 'break'

export default function PetWindow() {
  const loadPetStatus = usePetStore(s => s.loadPetStatus)
  const status = usePetStore(s => s.status)

  const [isDragging, setIsDragging] = useState(false)
  const [bubbleMessage, setBubbleMessage] = useState('')
  const [showBubble, setShowBubble] = useState(false)
  const [mode, setMode] = useState<PetMode>('class')
  const [clickAnim, setClickAnim] = useState(false)
  const [showControls, setShowControls] = useState(false)
  const [assetPath, setAssetPath] = useState<string | null>(null)
  const [assetType, setAssetType] = useState('emoji')
  const [scale, setScale] = useState(1.0)

  const bubbleTimerRef = useRef<number | null>(null)
  const controlsTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const dragPointerRef = useRef<number | null>(null)
  const dragMovedRef = useRef(false)
  const dragDistanceRef = useRef(0)
  const ignoreClickRef = useRef(false)

  useEffect(() => {
    const root = document.getElementById('root')
    const original = {
      html: document.documentElement.style.background,
      body: document.body.style.background,
      root: root?.style.background || '',
    }
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    if (root) root.style.background = 'transparent'
    document.body.classList.add('pet-window-mode')

    return () => {
      document.documentElement.style.background = original.html
      document.body.style.background = original.body
      if (root) root.style.background = original.root
      document.body.classList.remove('pet-window-mode')
    }
  }, [])

  useEffect(() => {
    loadPetStatus()
    window.electronAPI?.db.get("SELECT value FROM settings WHERE key = 'pet_window_scale'").then((row: unknown) => {
      const r = row as { value?: string } | undefined
      if (r?.value) setScale(Number(r.value) || 1)
    }).catch(() => {})

    const showBubbleCycle = () => {
      const pool = mode === 'class' ? CLASS_MESSAGES : BREAK_MESSAGES
      setBubbleMessage(pool[Math.floor(Math.random() * pool.length)])
      setShowBubble(true)
      setTimeout(() => setShowBubble(false), 4200)
      bubbleTimerRef.current = window.setTimeout(showBubbleCycle, 14000 + Math.random() * 14000)
    }
    bubbleTimerRef.current = window.setTimeout(showBubbleCycle, 6000)

    return () => {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
    }
  }, [loadPetStatus, mode])

  useEffect(() => {
    if (!status) return
    window.electronAPI.files.getAssetPath(status.stage, status.is_sick ? 'sick' : 'normal').then(result => {
      if (result.type !== 'emoji' && result.value) {
        setAssetType(result.type)
        setAssetPath(result.value)
      } else {
        setAssetType('emoji')
        setAssetPath(null)
      }
    }).catch(() => {
      setAssetType('emoji')
      setAssetPath(null)
    })
  }, [status?.stage, status?.is_sick])

  const revealControls = useCallback(() => {
    setShowControls(true)
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current)
    controlsTimerRef.current = window.setTimeout(() => setShowControls(false), 3800)
  }, [])

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setIsDragging(true)
    dragPointerRef.current = e.pointerId
    dragMovedRef.current = false
    dragDistanceRef.current = 0
    dragStartRef.current = { x: e.screenX, y: e.screenY }
    revealControls()
  }, [revealControls])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || dragPointerRef.current !== e.pointerId) return
    e.preventDefault()
    const dx = e.screenX - dragStartRef.current.x
    const dy = e.screenY - dragStartRef.current.y
    if (Math.abs(dx) + Math.abs(dy) > 0) {
      dragDistanceRef.current += Math.abs(dx) + Math.abs(dy)
      if (dragDistanceRef.current > 3) {
        dragMovedRef.current = true
      }
      dragStartRef.current = { x: e.screenX, y: e.screenY }
      window.electronAPI?.petWindow.onMove({ x: dx, y: dy })
    }
  }, [isDragging])

  const finishDrag = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragPointerRef.current !== e.pointerId) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    dragPointerRef.current = null
    setIsDragging(false)
    if (dragMovedRef.current) {
      ignoreClickRef.current = true
      void window.electronAPI?.petWindow.savePosition()
    }
    revealControls()
  }, [revealControls])

  const handleClick = useCallback(async (e: React.MouseEvent) => {
    if (isDragging || ignoreClickRef.current) {
      ignoreClickRef.current = false
      return
    }
    e.stopPropagation()
    playEffect('click')
    setClickAnim(true)
    setTimeout(() => setClickAnim(false), 500)
    const msg = await getAiResponse('click')
    setBubbleMessage(msg)
    setShowBubble(true)
    setTimeout(() => setShowBubble(false), 3000)
    revealControls()
  }, [isDragging, revealControls])

  const toggleMode = useCallback(() => setMode(prev => prev === 'class' ? 'break' : 'class'), [])
  const restoreMain = useCallback(() => window.electronAPI?.petWindow.toggle(), [])
  const closePet = useCallback(() => window.electronAPI?.petWindow.close(), [])

  const handleResize = useCallback(async (newScale: number) => {
    setScale(newScale)
    try { await window.electronAPI.petWindow.resize(newScale) } catch {}
  }, [])

  const currentState = status?.is_sick ? 'sick' : 'normal'
  const stage = (status?.stage ?? 'egg') as PetStage
  const petArt = DEFAULT_PET_ART[stage] ?? petAdult

  const animClass = isDragging ? 'opacity-95'
    : clickAnim ? 'animate-wiggle'
    : currentState === 'sick' ? 'animate-pulse-soft'
    : 'animate-bounce-soft'

  return (
    <div
      className="flex h-full w-full select-none flex-col items-center overflow-visible bg-transparent px-2 pb-2 pt-3"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      onMouseMove={revealControls}
    >
      <div className="h-[54px] w-full">
        <div
          className={`mx-auto max-w-[180px] transition-all duration-300 ${
            showBubble ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
          }`}
          style={{ transformOrigin: 'bottom center' }}
        >
          <div className="relative rounded-[8px] border border-pet-line/70 bg-white/95 px-3 py-1.5 text-center shadow-float backdrop-blur-sm">
            <p className="text-[11px] font-bold leading-snug text-pet-ink">{bubbleMessage}</p>
          </div>
          <div className="mx-auto -mt-1 h-2 w-2 rotate-45 border-b border-r border-pet-line/70 bg-white/95" />
        </div>
      </div>

      <button
        className={`relative flex flex-1 min-h-0 w-full items-center justify-center bg-transparent outline-none transition-transform ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} ${animClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={handleClick}
        aria-label="桌宠互动"
      >
        <div className="absolute bottom-5 h-8 w-2/3 rounded-full bg-pet-ink/10 blur-xl" />
        {assetPath && assetType !== 'emoji' ? (
          <LocalMedia
            filePath={assetPath}
            mediaType={assetType}
            className="relative h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(38,51,60,0.18)]"
            fallback={<img src={petArt} className="relative h-full w-full scale-125 object-contain" />}
          />
        ) : (
          <img
            src={petArt}
            draggable={false}
            className={`relative h-full w-full scale-125 object-contain drop-shadow-[0_10px_16px_rgba(38,51,60,0.18)] ${currentState === 'sick' ? 'filter-sick' : ''}`}
          />
        )}
      </button>

      <div className={`mt-1 flex flex-col items-center gap-1.5 rounded-[8px] bg-pet-ink/72 px-2 py-1.5 backdrop-blur-sm transition-all duration-300 ${
        showControls ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}>
        <div className="flex gap-1.5">
          <button onClick={toggleMode}
            className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-pet-ink shadow-sm active:scale-90">
            {mode === 'class' ? '下课' : '上课'}
          </button>
          <button onClick={restoreMain}
            className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-pet-ink shadow-sm active:scale-90">
            主窗口
          </button>
          <button onClick={closePet}
            className="rounded-full bg-state-danger px-2 py-1 text-[10px] font-bold text-white shadow-sm active:scale-90">
            关闭
          </button>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[8px] font-bold text-white/60">小</span>
          <input
            type="range"
            min="0.6"
            max="2.0"
            step="0.1"
            value={scale}
            onChange={e => handleResize(Number(e.target.value))}
            className="h-1 w-16 accent-pet-butter"
          />
          <span className="text-[8px] font-bold text-white/60">大</span>
        </div>
      </div>
    </div>
  )
}
