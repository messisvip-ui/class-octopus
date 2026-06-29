import { ipcMain, app } from 'electron'
import path from 'path'
import fs from 'fs'
import { getDatabase, saveDatabase } from './database'

function getSoundsDir(): string {
  const dir = path.join(app.getPath('userData'), 'sounds')
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}

// Store for custom sound paths
const soundCache: Map<string, string> = new Map()

function loadSoundCache(): void {
  const database = getDatabase()
  const stmt = database.prepare('SELECT * FROM sound_assets')
  soundCache.clear()
  while (stmt.step()) {
    const sound = stmt.getAsObject()
    if (sound.asset_type === 'custom' && sound.asset_path) {
      soundCache.set(sound.event_name as string, sound.asset_path as string)
    }
  }
  stmt.free()
}

export function registerAudioHandlers(): void {
  loadSoundCache()

  // Get all sound asset info
  ipcMain.handle('audio:getSounds', () => {
    const database = getDatabase()
    const stmt = database.prepare('SELECT * FROM sound_assets')
    const results: unknown[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    return results
  })

  // Play effect
  ipcMain.handle('audio:playEffect', (_event, effectName: string, volume?: number) => {
    const sound = soundCache.get(effectName)
    if (sound && fs.existsSync(sound)) {
      return { type: 'custom', path: sound, volume: volume ?? 0.7 }
    }
    return { type: 'synthetic', name: effectName, volume: volume ?? 0.7 }
  })

  // Save custom sound
  ipcMain.handle('audio:saveSound', (_event, effectName: string, sourcePath: string) => {
    const soundsDir = getSoundsDir()
    const ext = path.extname(sourcePath)
    const destPath = path.join(soundsDir, `${effectName}${ext}`)

    fs.copyFileSync(sourcePath, destPath)

    const database = getDatabase()
    database.run(
      'UPDATE sound_assets SET asset_type = ?, asset_path = ? WHERE event_name = ?',
      ['custom', destPath, effectName]
    )
    saveDatabase()

    soundCache.set(effectName, destPath)
    return { success: true, path: destPath }
  })

  // Reset sound
  ipcMain.handle('audio:resetSound', (_event, effectName: string) => {
    const database = getDatabase()
    database.run(
      'UPDATE sound_assets SET asset_type = ?, asset_path = NULL WHERE event_name = ?',
      ['synthetic', effectName]
    )
    saveDatabase()

    soundCache.delete(effectName)
    return { success: true }
  })

  // Preview sound
  ipcMain.handle('audio:previewSound', (_event, effectName: string) => {
    const sound = soundCache.get(effectName)
    if (sound && fs.existsSync(sound)) {
      return { type: 'custom', path: sound }
    }
    return { type: 'synthetic', name: effectName }
  })

  // Stop all
  ipcMain.handle('audio:stopAll', () => {
    return { success: true }
  })

  // Set volume
  ipcMain.handle('audio:setVolume', (_event, volume: number) => {
    const database = getDatabase()
    database.run(
      'UPDATE settings SET value = ? WHERE key = ?',
      [String(volume), 'sound_volume']
    )
    return { success: true }
  })
}
