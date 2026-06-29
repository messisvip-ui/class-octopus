import { useEffect, useRef, useState, useCallback } from 'react'
import { usePetStore } from '../stores/petStore'
import { getAiResponse } from '../lib/aiService'
import SpeechBubble from './SpeechBubble'

// Watches pet state changes and triggers AI speech bubbles
export default function AiManager() {
  const currentState = usePetStore(s => s.currentState)
  const status = usePetStore(s => s.status)

  const [bubble, setBubble] = useState({ visible: false, message: '' })

  const prevStateRef = useRef(currentState)
  const prevLevelRef = useRef(status?.level ?? 1)
  const prevStageRef = useRef(status?.stage ?? 'egg')
  const prevSickRef = useRef(status?.is_sick ?? 0)

  const showBubble = useCallback(async (scenario: string, data: Record<string, unknown> = {}) => {
    const msg = await getAiResponse(scenario, data)
    setBubble({ visible: true, message: msg })
    setTimeout(() => setBubble({ visible: false, message: '' }), 5000)
  }, [])

  useEffect(() => {
    const prevState = prevStateRef.current
    const prevLevel = prevLevelRef.current
    const prevStage = prevStageRef.current
    const prevSick = prevSickRef.current

    if (!status) return

    // Evolution
    if (prevState !== currentState && currentState === 'evolving') {
      showBubble('evolve', { stage: status.stage })
    }
    // Sick
    else if (currentState === 'sick' && prevSick === 0) {
      showBubble('sick')
    }
    // Healed
    else if (currentState === 'happy' && prevState === 'sick') {
      showBubble('heal')
    }
    // Level up (but not stage change which triggers evolve)
    else if (status.level > prevLevel && prevStage === status.stage) {
      showBubble('levelUp', { level: status.level })
    }

    prevStateRef.current = currentState
    prevLevelRef.current = status.level
    prevStageRef.current = status.stage
    prevSickRef.current = status.is_sick
  }, [currentState, status, showBubble])

  return (
    <SpeechBubble
      message={bubble.message}
      visible={bubble.visible}
      onDismiss={() => setBubble({ visible: false, message: '' })}
    />
  )
}
