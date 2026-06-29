import { useEffect, useRef } from 'react'
import { usePetStore } from '../stores/petStore'
import { useSound } from '../hooks/useSound'

// Watches pet state changes and plays appropriate sounds
export default function SoundManager() {
  const currentState = usePetStore(s => s.currentState)
  const status = usePetStore(s => s.status)
  const { play } = useSound()

  const prevStateRef = useRef(currentState)
  const prevLevelRef = useRef(status?.level ?? 1)
  const prevSickRef = useRef(status?.is_sick ?? 0)

  useEffect(() => {
    const prevState = prevStateRef.current
    const prevLevel = prevLevelRef.current
    const prevSick = prevSickRef.current

    // State transitions that trigger sounds
    if (prevState !== currentState) {
      if (currentState === 'evolving') {
        play('evolve')
      } else if (currentState === 'sick' && prevSick === 0) {
        play('sick')
      } else if (currentState === 'happy' && prevState === 'sick') {
        play('heal')
      }
    }

    // Level up
    if (status && status.level > prevLevel) {
      play('level_up')
    }

    prevStateRef.current = currentState
    prevLevelRef.current = status?.level ?? 1
    prevSickRef.current = status?.is_sick ?? 0
  }, [currentState, status, play])

  // This component renders nothing
  return null
}
