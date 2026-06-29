import { useEffect, useState } from 'react'
import { useSound } from '../hooks/useSound'

type CeremonyType = 'level-up' | 'reward' | 'monthly-star' | 'birthday' | 'challenge'
type CeremonyVariant = 'applause' | 'fireworks' | 'star-rain' | 'drumroll' | 'confetti'

interface CeremonyDetail {
  type: CeremonyType
  variant?: CeremonyVariant
  soundEffect?: string
  title: string
  subtitle?: string
  names?: string[]
}

const visualMap: Record<CeremonyType, { icon: string; accent: string; band: string }> = {
  'level-up': { icon: '✨', accent: 'text-pet-coral', band: 'from-pet-butter via-pet-pink to-pet-mint' },
  reward: { icon: '🏅', accent: 'text-pet-sage', band: 'from-pet-mint via-pet-butter to-pet-sky' },
  'monthly-star': { icon: '⭐', accent: 'text-pet-coral', band: 'from-pet-sky via-pet-pink to-pet-butter' },
  birthday: { icon: '🎂', accent: 'text-pet-coral', band: 'from-pet-pink via-pet-butter to-pet-sky' },
  challenge: { icon: '🎊', accent: 'text-pet-coral', band: 'from-pet-coral via-pet-butter to-pet-mint' },
}

export default function CeremonyOverlay() {
  const [ceremony, setCeremony] = useState<CeremonyDetail | null>(null)
  const { play } = useSound()

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<CeremonyDetail>).detail
      if (!detail?.title) return
      setCeremony(detail)
    }
    window.addEventListener('play-ceremony', handler)
    return () => window.removeEventListener('play-ceremony', handler)
  }, [])

  useEffect(() => {
    if (!ceremony) return
    const variant = ceremony.variant || (ceremony.type === 'challenge' ? 'confetti' : 'applause')
    void play(ceremony.soundEffect || variantToSound(variant))
    const timer = setTimeout(() => setCeremony(null), 8200)
    return () => clearTimeout(timer)
  }, [ceremony, play])

  if (!ceremony) return null

  const visual = visualMap[ceremony.type]
  const variant = ceremony.variant || (ceremony.type === 'challenge' ? 'confetti' : 'applause')
  const displayNames = ceremony.type === 'challenge' ? [] : (ceremony.names || [])

  return (
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-pet-ink/58 p-6 backdrop-blur-sm"
      onClick={() => setCeremony(null)}
    >
      <div className="relative w-full max-w-4xl overflow-hidden rounded-[8px] border border-white/60 bg-pet-paper text-center shadow-float animate-pop">
        <div className={`h-3 bg-gradient-to-r ${visual.band}`} />
        <CeremonyMotion variant={variant} />
        <div className="absolute left-8 top-10 text-4xl opacity-45 animate-float">✦</div>
        <div className="absolute right-10 top-16 text-5xl opacity-35 animate-bounce-soft">✧</div>
        <div className="absolute bottom-8 left-14 text-4xl opacity-35 animate-float">★</div>

        <div className="relative px-8 py-12 lg:px-14 lg:py-16">
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border border-pet-line bg-white text-6xl shadow-card">
            {visual.icon}
          </div>
          <div className={`mt-7 text-sm font-black uppercase tracking-[0.22em] ${visual.accent}`}>
            CLASS CEREMONY
          </div>
          <h2 className="mt-3 font-display text-4xl font-black leading-tight text-pet-ink lg:text-6xl">
            {ceremony.title}
          </h2>
          {ceremony.subtitle && (
            <p className="mx-auto mt-5 max-w-2xl text-xl font-bold leading-relaxed text-pet-ink/70">
              {ceremony.subtitle}
            </p>
          )}
          {displayNames.length > 0 && (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {displayNames.slice(0, 12).map(name => (
                <span key={name} className="rounded-full bg-white px-5 py-2 text-lg font-black text-pet-ink shadow-card">
                  {name}
                </span>
              ))}
            </div>
          )}
          <button className="touch-btn mt-10 bg-pet-ink px-7 py-3 text-sm font-bold text-white">
            轻触收起
          </button>
        </div>
      </div>
    </div>
  )
}

function variantToSound(variant: CeremonyVariant) {
  if (variant === 'confetti') return 'ceremony_confetti'
  if (variant === 'fireworks') return 'ceremony_fireworks'
  if (variant === 'star-rain') return 'ceremony_star_rain'
  if (variant === 'drumroll') return 'ceremony_drumroll'
  return 'ceremony_applause'
}

function CeremonyMotion({ variant }: { variant: CeremonyVariant }) {
  if (variant === 'confetti') {
    const colors = ['#F25F4C', '#FFE08A', '#74D6BE', '#85C8F4', '#A89AD9', '#F7A072']
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 34 }).map((_, i) => (
          <span
            key={`piece-${i}`}
            className="ceremony-confetti-piece absolute rounded-sm"
            style={{
              left: `${3 + (i * 17) % 94}%`,
              top: `${-10 + (i % 6) * 4}%`,
              width: `${8 + (i % 3) * 4}px`,
              height: `${16 + (i % 4) * 5}px`,
              background: colors[i % colors.length],
              animationDelay: `${(i % 11) * 0.13}s`,
              animationDuration: `${2.1 + (i % 5) * 0.22}s`,
              ['--drift' as string]: `${(i % 2 ? 1 : -1) * (22 + (i % 5) * 11)}px`,
              ['--spin' as string]: `${240 + (i % 7) * 50}deg`,
            }}
          />
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={`ribbon-${i}`}
            className="ceremony-confetti-piece absolute h-1.5 w-24 rounded-full opacity-80"
            style={{
              left: `${4 + (i * 23) % 88}%`,
              top: `${4 + (i % 4) * 9}%`,
              background: colors[(i + 2) % colors.length],
              animationDelay: `${0.2 + (i % 6) * 0.16}s`,
              animationDuration: `${2.4 + (i % 4) * 0.2}s`,
              ['--drift' as string]: `${(i % 2 ? -1 : 1) * (36 + (i % 3) * 18)}px`,
              ['--spin' as string]: `${90 + (i % 5) * 45}deg`,
            }}
          />
        ))}
      </div>
    )
  }

  if (variant === 'fireworks') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 18 }).map((_, i) => (
          <span
            key={i}
            className="absolute h-3 w-3 rounded-full bg-pet-coral animate-pop"
            style={{
              left: `${8 + (i * 17) % 84}%`,
              top: `${8 + (i * 23) % 64}%`,
              animationDelay: `${(i % 6) * 0.12}s`,
              boxShadow: '0 0 18px rgba(242,95,76,0.55)',
            }}
          />
        ))}
      </div>
    )
  }

  if (variant === 'star-rain') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 26 }).map((_, i) => (
          <span
            key={i}
            className="absolute text-2xl text-pet-butter animate-bounce-soft"
            style={{
              left: `${4 + (i * 13) % 92}%`,
              top: `${-4 + (i % 5) * 6}%`,
              animationDelay: `${(i % 9) * 0.16}s`,
            }}
          >
            ★
          </span>
        ))}
      </div>
    )
  }

  if (variant === 'drumroll') {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center gap-3 pb-6 opacity-35">
        {Array.from({ length: 10 }).map((_, i) => (
          <span key={i} className="h-16 w-3 rounded-full bg-pet-ink animate-pulse-soft" style={{ animationDelay: `${i * 0.08}s` }} />
        ))}
      </div>
    )
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 20 }).map((_, i) => (
        <span
          key={i}
          className="absolute text-3xl animate-pop"
          style={{
            left: `${5 + (i * 19) % 88}%`,
            top: `${12 + (i * 29) % 70}%`,
            animationDelay: `${(i % 7) * 0.1}s`,
          }}
        >
          👏
        </span>
      ))}
    </div>
  )
}
