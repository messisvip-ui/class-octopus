// Web Audio API based synthetic sound effects for Class OCPet
// Generates cute, soft sounds without external audio files

let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null

function getContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
    masterGain = audioCtx.createGain()
    masterGain.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

function getMasterGain(): GainNode {
  getContext()
  return masterGain!
}

export function setVolume(volume: number): void {
  const gain = getMasterGain()
  gain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), getContext().currentTime)
}

// 🎵 Positive score sound - cheerful ascending "ding!"
export function playScorePositive(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(523, ctx.currentTime)       // C5
  osc.frequency.setValueAtTime(659, ctx.currentTime + 0.08) // E5
  osc.frequency.setValueAtTime(784, ctx.currentTime + 0.16) // G5

  oscGain.gain.setValueAtTime(0.3, ctx.currentTime)
  oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)

  osc.connect(oscGain)
  oscGain.connect(gain)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.35)
}

// 💧 Negative score sound - gentle descending
export function playScoreNegative(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(440, ctx.currentTime)       // A4
  osc.frequency.setValueAtTime(370, ctx.currentTime + 0.1)  // F#4
  osc.frequency.setValueAtTime(330, ctx.currentTime + 0.2)  // E4

  oscGain.gain.setValueAtTime(0.2, ctx.currentTime)
  oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)

  osc.connect(oscGain)
  oscGain.connect(gain)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.4)
}

// 🎉 Level up sound - triumphant fanfare
export function playLevelUp(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const notes = [523, 659, 784, 1047] // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12)

    oscGain.gain.setValueAtTime(0, ctx.currentTime + i * 0.12)
    oscGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + i * 0.12 + 0.05)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.12 + 0.3)

    osc.connect(oscGain)
    oscGain.connect(gain)

    osc.start(ctx.currentTime + i * 0.12)
    osc.stop(ctx.currentTime + i * 0.12 + 0.35)
  })
}

// ✨ Evolution sound - magical sparkle sequence
export function playEvolve(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  // Rising shimmer
  for (let i = 0; i < 8; i++) {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()

    osc.type = 'sine'
    const baseFreq = 600 + i * 80
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime + i * 0.1)
    osc.frequency.setValueAtTime(baseFreq + 100, ctx.currentTime + i * 0.1 + 0.05)

    oscGain.gain.setValueAtTime(0, ctx.currentTime + i * 0.1)
    oscGain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.1 + 0.03)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.2)

    osc.connect(oscGain)
    oscGain.connect(gain)

    osc.start(ctx.currentTime + i * 0.1)
    osc.stop(ctx.currentTime + i * 0.1 + 0.25)
  }
}

// 😢 Sick sound - sad descending minor
export function playSick(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(440, ctx.currentTime)
  osc.frequency.linearRampToValueAtTime(350, ctx.currentTime + 0.3)
  osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 0.6)

  oscGain.gain.setValueAtTime(0.2, ctx.currentTime)
  oscGain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.3)
  oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8)

  osc.connect(oscGain)
  oscGain.connect(gain)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.8)
}

// 💖 Heal sound - warm ascending recovery
export function playHeal(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const notes = [392, 523, 659, 784] // G4 C5 E5 G5
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15)

    oscGain.gain.setValueAtTime(0, ctx.currentTime + i * 0.15)
    oscGain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + i * 0.15 + 0.05)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.4)

    osc.connect(oscGain)
    oscGain.connect(gain)

    osc.start(ctx.currentTime + i * 0.15)
    osc.stop(ctx.currentTime + i * 0.15 + 0.45)
  })
}

// 👆 Click sound - soft tap
export function playClick(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(800, ctx.currentTime)

  oscGain.gain.setValueAtTime(0.15, ctx.currentTime)
  oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08)

  osc.connect(oscGain)
  oscGain.connect(gain)

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.1)
}

// 🌟 Daily greeting - cheerful melody
export function playDaily(): void {
  const ctx = getContext()
  const gain = getMasterGain()

  const notes = [523, 587, 659, 698, 784, 880, 988, 1047] // C major scale
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08)

    oscGain.gain.setValueAtTime(0, ctx.currentTime + i * 0.08)
    oscGain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + i * 0.08 + 0.02)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.08 + 0.15)

    osc.connect(oscGain)
    oscGain.connect(gain)

    osc.start(ctx.currentTime + i * 0.08)
    osc.stop(ctx.currentTime + i * 0.08 + 0.2)
  })
}

export function playCeremonyApplause(): void {
  const ctx = getContext()
  const gain = getMasterGain()
  for (let i = 0; i < 18; i++) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.055), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let j = 0; j < data.length; j++) {
      data[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / data.length, 2)
    }
    const source = ctx.createBufferSource()
    const clapGain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(900 + Math.random() * 900, ctx.currentTime)
    clapGain.gain.setValueAtTime(0.16, ctx.currentTime + i * 0.055)
    clapGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.055 + 0.12)
    source.buffer = buffer
    source.connect(filter)
    filter.connect(clapGain)
    clapGain.connect(gain)
    source.start(ctx.currentTime + i * 0.055)
  }
}

export function playCeremonyFireworks(): void {
  const ctx = getContext()
  const gain = getMasterGain()
  const notes = [523, 659, 784, 1047, 1319, 1568]
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + i * 0.08 + 0.18)
    oscGain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.08)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.08 + 0.35)
    osc.connect(oscGain)
    oscGain.connect(gain)
    osc.start(ctx.currentTime + i * 0.08)
    osc.stop(ctx.currentTime + i * 0.08 + 0.38)
  })
}

export function playCeremonyStarRain(): void {
  const ctx = getContext()
  const gain = getMasterGain()
  for (let i = 0; i < 12; i++) {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880 + i * 52, ctx.currentTime + i * 0.055)
    osc.frequency.exponentialRampToValueAtTime(1320 + i * 68, ctx.currentTime + i * 0.055 + 0.08)
    oscGain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.055)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.055 + 0.18)
    osc.connect(oscGain)
    oscGain.connect(gain)
    osc.start(ctx.currentTime + i * 0.055)
    osc.stop(ctx.currentTime + i * 0.055 + 0.2)
  }
}

export function playCeremonyDrumroll(): void {
  const ctx = getContext()
  const gain = getMasterGain()
  for (let i = 0; i < 14; i++) {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(i % 2 ? 130 : 170, ctx.currentTime + i * 0.07)
    oscGain.gain.setValueAtTime(0.08 + i * 0.006, ctx.currentTime + i * 0.07)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.07 + 0.08)
    osc.connect(oscGain)
    oscGain.connect(gain)
    osc.start(ctx.currentTime + i * 0.07)
    osc.stop(ctx.currentTime + i * 0.07 + 0.09)
  }
}

export function playCeremonyConfetti(): void {
  const ctx = getContext()
  const gain = getMasterGain()
  const notes = [784, 988, 1175, 1319, 1568, 1760]
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = i % 2 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, ctx.currentTime + i * 0.07 + 0.12)
    oscGain.gain.setValueAtTime(0, ctx.currentTime + i * 0.07)
    oscGain.gain.linearRampToValueAtTime(0.13, ctx.currentTime + i * 0.07 + 0.02)
    oscGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.07 + 0.24)
    osc.connect(oscGain)
    oscGain.connect(gain)
    osc.start(ctx.currentTime + i * 0.07)
    osc.stop(ctx.currentTime + i * 0.07 + 0.26)
  })
}

// Map event names to functions
const soundMap: Record<string, () => void> = {
  score_positive: playScorePositive,
  score_negative: playScoreNegative,
  level_up: playLevelUp,
  evolve: playEvolve,
  sick: playSick,
  heal: playHeal,
  click: playClick,
  daily: playDaily,
  ceremony_applause: playCeremonyApplause,
  ceremony_fireworks: playCeremonyFireworks,
  ceremony_star_rain: playCeremonyStarRain,
  ceremony_drumroll: playCeremonyDrumroll,
  ceremony_confetti: playCeremonyConfetti,
}

// Main play function
export function playEffect(effectName: string): void {
  const fn = soundMap[effectName]
  if (fn) {
    fn()
  }
}

// Play from custom file (using HTML5 Audio)
export function playCustomSound(filePath: string, volume: number = 0.7): void {
  try {
    const audio = new Audio(filePath)
    audio.volume = volume
    audio.play().catch(() => {
      // Custom file not available, fallback to synthetic
      console.warn('Custom sound file not found:', filePath)
    })
  } catch {
    console.warn('Failed to play custom sound:', filePath)
  }
}
