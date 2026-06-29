import { useSettingsStore } from '../stores/settingsStore'

export default function AnnouncementManager() {
  const settings = useSettingsStore(s => s.settings)
  const setSetting = useSettingsStore(s => s.setSetting)

  const enabled = settings['announcement_enabled'] === 'true'

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">顶部滚动公告</h2>
        <p className="mt-1 text-sm text-pet-ink/55">
          适合播放课堂提醒、临时通知、活动安排，会显示在主界面最上方。
        </p>
      </div>

      <section className="workspace-panel p-4">
        <label className="mb-4 flex items-center justify-between gap-3 rounded-[8px] bg-white px-3 py-3">
          <span className="text-sm font-bold text-pet-ink">启用公告</span>
          <button
            onClick={() => setSetting('announcement_enabled', enabled ? 'false' : 'true')}
            className={`h-7 w-14 rounded-full p-1 transition ${enabled ? 'bg-pet-mint' : 'bg-pet-line'}`}
          >
            <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${enabled ? 'translate-x-7' : ''}`} />
          </button>
        </label>

        <label className="mb-1 block text-xs font-semibold text-pet-ink/55">公告内容</label>
        <textarea
          value={settings['announcement_text'] || ''}
          onChange={e => setSetting('announcement_text', e.target.value)}
          placeholder="例如：今天下午第二节课后进行大扫除，请各小组准备好工具。"
          className="h-32 w-full resize-none rounded-[8px] border border-pet-line bg-white px-3 py-3 text-sm text-pet-ink outline-none focus:ring-2 focus:ring-pet-mint/40"
        />

        <label className="mb-1 mt-4 block text-xs font-semibold text-pet-ink/55">
          滚动速度：{settings['announcement_speed'] || '28'}
        </label>
        <input
          type="range"
          min="10"
          max="40"
          value={settings['announcement_speed'] || '28'}
          onChange={e => setSetting('announcement_speed', e.target.value)}
          className="w-full accent-pet-coral"
        />
      </section>

      <section className="overflow-hidden rounded-[8px] border border-pet-line bg-white shadow-card">
        <div className="relative h-10 overflow-hidden bg-pet-ink text-white">
          <div className="absolute left-0 top-0 flex h-full items-center bg-pet-coral px-4 text-sm font-black">公告</div>
          <div className="ml-20 flex h-full items-center overflow-hidden">
            <div
              className="announcement-marquee whitespace-nowrap text-base font-bold"
              style={{ animationDuration: `${Math.max(10, 50 - Number(settings['announcement_speed'] || 28))}s` }}
            >
              {settings['announcement_text'] || '公告预览会显示在这里'}
              <span className="mx-10 text-pet-butter">•</span>
              {settings['announcement_text'] || '公告预览会显示在这里'}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
