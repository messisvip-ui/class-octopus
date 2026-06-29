import { useEffect, useState, type DragEvent } from 'react'
import LocalMedia from './LocalMedia'
import { PET_PRESETS } from '../lib/petPresets'
import { useSettingsStore } from '../stores/settingsStore'
import petEgg from '../assets/pet-egg.png'
import petChild from '../assets/pet-child.png'
import petAdult from '../assets/pet-adult.png'
import type { AssetMapping } from '../types'

const STAGES = [
  { key: 'egg' as const, label: '蛋阶段', desc: 'Lv.1-5', art: petEgg },
  { key: 'child' as const, label: '幼年期', desc: 'Lv.6-15', art: petChild },
  { key: 'adult' as const, label: '成长期', desc: 'Lv.16+', art: petAdult },
]

const STATES = [
  { key: 'normal' as const, label: '正常', tone: 'bg-pet-mint/15 text-pet-sage' },
  { key: 'happy' as const, label: '开心', tone: 'bg-pet-butter/35 text-pet-ink' },
  { key: 'sick' as const, label: '生病', tone: 'bg-state-danger/10 text-state-danger' },
  { key: 'evolving' as const, label: '进化', tone: 'bg-pet-lavender/20 text-pet-ink' },
]

export default function AssetSettings() {
  const [assets, setAssets] = useState<AssetMapping[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [draggingSlot, setDraggingSlot] = useState<string | null>(null)
  const settings = useSettingsStore(s => s.settings)
  const loadSettings = useSettingsStore(s => s.loadSettings)

  useEffect(() => {
    loadAssets()
    loadSettings()
  }, [])

  const loadAssets = async () => {
    try {
      const data = await window.electronAPI.db.all(
        'SELECT * FROM asset_mappings ORDER BY stage, state'
      )
      setAssets(data as AssetMapping[])
    } catch (e) {
      console.error('Failed to load assets:', e)
    }
  }

  const showMessage = (text: string) => {
    setMessage(text)
    setTimeout(() => setMessage(null), 2200)
  }

  const saveAsset = async (stage: string, state: string, sourcePath: string) => {
    const result = await window.electronAPI.files.saveAsset(stage, state, sourcePath)
    if (result.success) {
      showMessage('素材已替换')
      loadAssets()
    }
  }

  const handleReplace = async (stage: string, state: string) => {
    try {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*,video/*,.gif,.mp4'
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (!file) return
        await saveAsset(stage, state, file.path)
      }
      input.click()
    } catch (e) {
      showMessage(`替换失败: ${e}`)
    }
  }

  const handleDrop = async (event: DragEvent<HTMLButtonElement>, stage: string, state: string) => {
    event.preventDefault()
    setDraggingSlot(null)
    const file = event.dataTransfer.files?.[0]
    if (!file) return
    await saveAsset(stage, state, file.path)
  }

  const handleReset = async (stage: string, state: string) => {
    try {
      await window.electronAPI.files.resetAsset(stage, state)
      showMessage('已恢复默认素材')
      loadAssets()
    } catch (e) {
      console.error('Failed to reset asset:', e)
    }
  }

  const handlePreset = async (presetId: string) => {
    const result = await window.electronAPI.files.applyPetPreset(presetId)
    if (result.success) {
      showMessage('已切换班宠预设')
      await loadAssets()
      await loadSettings()
    } else {
      showMessage(result.error || '预设切换失败')
    }
  }

  const getAsset = (stage: string, state: string) => {
    return assets.find(a => a.stage === stage && a.state === state)
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-lg font-bold text-pet-ink">神兽素材管理</h2>
        <p className="mt-1 text-sm text-pet-ink/55">支持 PNG、JPG、GIF、MP4；每个槽位都保留默认班宠兜底。</p>
      </div>

      {message && (
        <div className="rounded-[8px] border border-pet-mint/35 bg-pet-mint/20 px-4 py-3 text-sm font-bold text-pet-ink animate-fade-in-up">
          {message}
        </div>
      )}

      <section className="workspace-panel overflow-hidden">
        <div className="border-b border-pet-line/75 bg-white/75 px-4 py-3">
          <h3 className="text-base font-bold text-pet-ink">内置班宠套装</h3>
          <p className="text-xs font-semibold text-pet-ink/45">先选一套直接用；之后仍可在下方单独替换任意状态素材。</p>
        </div>
        <div className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {PET_PRESETS.map(preset => {
            const active = settings['pet_preset_id'] === preset.id
            return (
              <button
                key={preset.id}
                onClick={() => handlePreset(preset.id)}
                className={`flex min-h-[230px] flex-col overflow-hidden border bg-white text-left shadow-card transition-all active:scale-95 ${
                  active ? 'border-pet-coral ring-2 ring-pet-coral/25' : 'border-pet-line hover:border-pet-mint'
                }`}
                style={{ borderRadius: 8 }}
              >
                <div className="flex h-36 items-center justify-center bg-[radial-gradient(circle_at_center,rgba(255,224,138,0.28),transparent_54%),linear-gradient(180deg,#fffdf7,#eefaf6)] p-2">
                  <img src={preset.preview} className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(38,51,60,0.16)]" />
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-black text-pet-ink">{preset.name}</div>
                    {active && <span className="rounded-full bg-pet-coral px-2 py-0.5 text-[10px] font-black text-white">使用中</span>}
                  </div>
                  <div className="mt-1 text-xs font-black text-pet-sage">{preset.style}</div>
                  <p className="mt-2 text-xs leading-relaxed text-pet-ink/55">{preset.description}</p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        {STAGES.map(stage => (
          <section key={stage.key} className="workspace-panel overflow-hidden">
            <div className="border-b border-pet-line/75 bg-white/75 px-4 py-3">
              <h3 className="text-base font-bold text-pet-ink">{stage.label}</h3>
              <p className="text-xs font-semibold text-pet-ink/45">{stage.desc}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3">
              {STATES.map(state => {
                const slotId = `${stage.key}-${state.key}`
                const asset = getAsset(stage.key, state.key)
                const isCustom = Boolean(asset && asset.asset_type !== 'emoji' && asset.asset_path)
                const isDragging = draggingSlot === slotId

                return (
                  <div key={state.key} className="space-y-2">
                    <button
                      onClick={() => handleReplace(stage.key, state.key)}
                      onDragOver={(e) => {
                        e.preventDefault()
                        setDraggingSlot(slotId)
                      }}
                      onDragLeave={() => setDraggingSlot(null)}
                      onDrop={(e) => handleDrop(e, stage.key, state.key)}
                      className={`
                        relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden border-2 border-dashed bg-white transition-all active:scale-95
                        ${isDragging
                          ? 'border-pet-coral bg-pet-pink/70'
                          : isCustom
                            ? 'border-pet-mint bg-pet-mint/10'
                            : 'border-pet-line hover:border-pet-mint hover:bg-pet-paper'
                        }
                      `}
                      style={{ borderRadius: 8 }}
                      title="点击或拖入素材"
                    >
                      {isCustom ? (
                        <LocalMedia
                          filePath={asset?.asset_path}
                          mediaType={asset?.asset_type}
                          className="h-full w-full object-contain p-2"
                          fallback={<img src={stage.art} className="h-full w-full object-contain p-3" />}
                        />
                      ) : (
                        <img
                          src={stage.art}
                          className={`h-full w-full object-contain p-3 ${state.key === 'sick' ? 'filter-sick' : ''}`}
                        />
                      )}

                      <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${state.tone}`}>
                        {state.label}
                      </span>
                      {isCustom && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-pet-ink px-2 py-0.5 text-[10px] font-bold text-white">
                          自定义
                        </span>
                      )}
                    </button>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-pet-ink/55">
                        {isCustom ? asset?.asset_type.replace('custom_', '').toUpperCase() : '默认'}
                      </span>
                      {isCustom && (
                        <button
                          onClick={() => handleReset(stage.key, state.key)}
                          className="text-xs font-bold text-state-danger/70 transition hover:text-state-danger"
                        >
                          恢复
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
