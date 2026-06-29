import { useSettingsStore } from '../stores/settingsStore'

export default function AnnouncementBar() {
  const settings = useSettingsStore(s => s.settings)
  const enabled = settings['announcement_enabled'] === 'true'
  const text = (settings['announcement_text'] || '').trim()
  const speed = Number(settings['announcement_speed'] || 28)

  if (!enabled || !text) return null

  return (
    <div className="relative z-20 h-10 shrink-0 overflow-hidden border-b border-pet-line/80 bg-pet-ink text-white">
      <div className="absolute left-0 top-0 flex h-full items-center bg-pet-coral px-4 text-sm font-black">
        公告
      </div>
      <div className="ml-20 flex h-full items-center overflow-hidden">
        <div
          className="announcement-marquee whitespace-nowrap text-base font-bold"
          style={{ animationDuration: `${Math.max(10, 50 - speed)}s` }}
        >
          {text}
          <span className="mx-10 text-pet-butter">•</span>
          {text}
        </div>
      </div>
    </div>
  )
}
