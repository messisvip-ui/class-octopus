import { useEffect, useCallback } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
}

export default function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose()
  }, [onClose])

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, handleKeyDown])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal content */}
      <div className="relative bg-white rounded-3xl shadow-soft-lg max-w-lg w-[90%] max-h-[80vh] overflow-hidden animate-pop z-10">
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-pet-peach/20">
            <h2 className="text-lg font-bold text-pet-chocolate font-display">{title}</h2>
            <button
              onClick={onClose}
              className="touch-btn w-8 h-8 bg-pet-cream/80 rounded-full text-pet-chocolate/60 hover:bg-pet-peach/20 active:scale-90 transition-all text-lg leading-none"
            >
              ✕
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto max-h-[calc(80vh-80px)] touch-scroll">
          {children}
        </div>
      </div>
    </div>
  )
}
