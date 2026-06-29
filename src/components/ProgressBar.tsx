interface ProgressBarProps {
  value: number
  max: number
  label?: string
  showPercent?: boolean
  colorClass?: string
  size?: 'sm' | 'md' | 'lg'
  animate?: boolean
}

export default function ProgressBar({
  value,
  max,
  label,
  showPercent = false,
  colorClass = 'bg-gradient-to-r from-pet-peach to-pet-coral',
  size = 'md',
  animate = true,
}: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.floor((value / max) * 100)) : 0

  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-3',
    lg: 'h-4',
  }

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex justify-between text-xs text-pet-chocolate/60 mb-1">
          {label && <span>{label}</span>}
          {showPercent && <span>{percent}%</span>}
        </div>
      )}
      <div className={`${sizeClasses[size]} bg-white/50 rounded-full overflow-hidden shadow-inner-soft`}>
        <div
          className={`h-full rounded-full ${colorClass} ${
            animate ? 'transition-all duration-700 ease-out' : ''
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
