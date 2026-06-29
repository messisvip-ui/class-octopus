import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSettingsStore } from '../stores/settingsStore'
import { useStudentStore } from '../stores/studentStore'

function keyOfToday() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${month}-${day}`
}

function birthdayKey(birthday: string | null | undefined) {
  if (!birthday) return ''
  const match = birthday.match(/(\d{2})-(\d{2})$/)
  return match ? `${match[1]}-${match[2]}` : ''
}

export default function BirthdayDanmaku() {
  const students = useStudentStore(s => s.students)
  const settings = useSettingsStore(s => s.settings)
  const [active, setActive] = useState(false)
  const [nonce, setNonce] = useState(0)
  const playedRef = useRef('')

  const birthdayStudents = useMemo(
    () => students.filter(s => birthdayKey(s.birthday) === keyOfToday()),
    [students]
  )

  const play = useCallback(() => {
    if (birthdayStudents.length === 0) return
    setNonce(n => n + 1)
    setActive(true)
    setTimeout(() => setActive(false), 10500)
  }, [birthdayStudents.length])

  useEffect(() => {
    const handler = () => play()
    window.addEventListener('play-birthday-blessing', handler)
    return () => window.removeEventListener('play-birthday-blessing', handler)
  }, [play])

  useEffect(() => {
    if (settings['birthday_blessing_enabled'] === 'false' || birthdayStudents.length === 0) return
    const today = new Date().toDateString()
    const storageKey = `birthday-played-${today}`
    if (playedRef.current === storageKey || localStorage.getItem(storageKey)) return

    const mode = settings['birthday_blessing_mode'] || 'random'
    let timer: number | null = null
    let interval: number | null = null

    if (mode === 'scheduled') {
      interval = window.setInterval(() => {
        const now = new Date()
        const current = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        if (current === (settings['birthday_blessing_time'] || '08:00')) {
          playedRef.current = storageKey
          localStorage.setItem(storageKey, '1')
          play()
          if (interval) clearInterval(interval)
        }
      }, 15000)
    } else {
      timer = window.setTimeout(() => {
        playedRef.current = storageKey
        localStorage.setItem(storageKey, '1')
        play()
      }, 9000 + Math.random() * 25000)
    }

    return () => {
      if (timer) clearTimeout(timer)
      if (interval) clearInterval(interval)
    }
  }, [
    birthdayStudents.length,
    play,
    settings['birthday_blessing_enabled'],
    settings['birthday_blessing_mode'],
    settings['birthday_blessing_time'],
  ])

  if (!active || birthdayStudents.length === 0) return null

  const template = settings['birthday_blessing_template'] || '祝{name}同学生日快乐！愿你今天被好运和笑容包围！'
  const messages = birthdayStudents.flatMap(student => {
    const text = template.split('{name}').join(student.name)
    return [
      text,
      `${student.name}，今天是你的闪光日！`,
      `全班一起祝 ${student.name} 生日快乐！`,
      `把掌声送给小寿星 ${student.name}！`,
    ]
  })

  return (
    <div key={nonce} className="pointer-events-none fixed inset-0 z-[9000] overflow-hidden bg-pet-ink/12 backdrop-blur-[1px]">
      <div className="absolute left-1/2 top-20 -translate-x-1/2 rounded-[8px] bg-pet-ink/85 px-6 py-3 text-center shadow-float">
        <div className="text-xl font-black text-white">生日快乐</div>
        <div className="mt-1 text-sm font-bold text-pet-butter">{birthdayStudents.map(s => s.name).join('、')}</div>
      </div>
      {Array.from({ length: 26 }).map((_, index) => {
        const msg = messages[index % messages.length]
        const top = 18 + (index % 13) * 5.4
        const duration = 7 + (index % 6) * 0.75
        const delay = (index % 8) * 0.35
        const colors = ['text-white', 'text-pet-butter', 'text-pet-mint', 'text-pet-sky', 'text-pet-pink']
        return (
          <div
            key={index}
            className={`birthday-danmaku absolute whitespace-nowrap text-2xl font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.28)] ${colors[index % colors.length]}`}
            style={{
              top: `${top}%`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
            }}
          >
            {msg}
          </div>
        )
      })}
    </div>
  )
}
