import { ipcMain, app, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import { getDatabase, saveDatabase } from './database'

const PRESET_STAGES = ['egg', 'child', 'adult'] as const
const PRESET_STATES = ['normal', 'happy', 'sick', 'evolving'] as const

function getAssetsDir(): string {
  const dir = path.join(app.getPath('userData'), 'assets')
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}

function getBackupDir(): string {
  const dir = path.join(app.getPath('userData'), 'backups')
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}

function sanitizePresetId(presetId: string): string {
  return presetId.replace(/[^a-z0-9-]/gi, '')
}

function assetTypeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.mp4') return 'custom_video'
  if (ext === '.gif') return 'custom_gif'
  return 'custom_image'
}

function getPresetAssetPath(presetId: string, stage = 'adult', state = 'normal', includeLegacyFallback = true): string | null {
  const safeId = sanitizePresetId(presetId)
  const stageFile = `${stage}-${state}.png`
  const candidates = [
    path.join(process.cwd(), 'src/assets/pet-presets', safeId, stageFile),
    path.join(process.resourcesPath || '', 'pet-presets', safeId, stageFile),
  ]
  if (includeLegacyFallback) {
    candidates.push(
      path.join(process.cwd(), 'src/assets/pet-presets', `${safeId}.png`),
      path.join(process.resourcesPath || '', 'pet-presets', `${safeId}.png`)
    )
  }
  return candidates.find(candidate => fs.existsSync(candidate)) || null
}

export function registerFileHandlers(): void {
  // Export all data to portable JSON
  ipcMain.handle('files:exportData', async () => {
    const database = getDatabase()

    // Collect all data using sql.js API
    const allData = (table: string) => {
      const stmt = database.prepare(`SELECT * FROM ${table}`)
      const results: unknown[] = []
      while (stmt.step()) {
        results.push(stmt.getAsObject())
      }
      stmt.free()
      return results
    }

    const students = allData('students')
    const scoringLogs = allData('scoring_logs')
    const petStatus = allData('pet_status')
    const settings = allData('settings')
    const behaviorCards = allData('behavior_cards')
    const rewards = allData('rewards')
    const rewardClaimLogs = allData('reward_claim_logs')
    const assetMappings = allData('asset_mappings')
    const soundAssets = allData('sound_assets')
    const tasks = allData('tasks')
    const taskCompletions = allData('task_completions')
    const diaries = allData('diaries')

    const exportData = {
      version: '3.0.2',
      exportedAt: new Date().toISOString(),
      data: {
        students,
        scoringLogs,
        petStatus: petStatus[0] || null,
        settings,
        behaviorCards,
        rewards,
        rewardClaimLogs,
        assetMappings,
        soundAssets,
        tasks,
        taskCompletions,
        diaries,
      },
    }

    const result = await dialog.showSaveDialog({
      title: '导出班级数据',
      defaultPath: `class-ocpet-backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
    })

    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, JSON.stringify(exportData, null, 2), 'utf-8')
      return { success: true, path: result.filePath }
    }

    return { success: false, canceled: true }
  })

  // Import data from JSON
  ipcMain.handle('files:importData', async () => {
    const result = await dialog.showOpenDialog({
      title: '导入班级数据',
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
      properties: ['openFile'],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true }
    }

    try {
      const rawData = fs.readFileSync(result.filePaths[0], 'utf-8')
      const importData = JSON.parse(rawData)

      if (!importData.version || !importData.data) {
        return { success: false, error: '无效的备份文件格式' }
      }

      const database = getDatabase()

      // Clear existing data
      database.run('DELETE FROM reward_claim_logs')
      database.run('DELETE FROM task_completions')
      database.run('DELETE FROM scoring_logs')
      database.run('DELETE FROM diaries')
      database.run('DELETE FROM tasks')
      database.run('DELETE FROM students')
      database.run('DELETE FROM rewards')

      // Import students
      for (const s of importData.data.students || []) {
        database.run(
          'INSERT OR REPLACE INTO students (id, student_id, name, total_points, birthday, group_name, avatar_path, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [s.id, s.student_id, s.name, s.total_points || 0, s.birthday || null, s.group_name || '', s.avatar_path || null, s.is_active ?? 1, s.created_at || new Date().toISOString(), s.updated_at || new Date().toISOString()]
        )
      }

      // Import scoring logs
      for (const l of importData.data.scoringLogs || []) {
        database.run(
          'INSERT OR REPLACE INTO scoring_logs (id, student_id, behavior_name, behavior_category, action_group_id, points, pet_exp_change, pet_health_change, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [l.id, l.student_id, l.behavior_name, l.behavior_category, l.action_group_id || null, l.points, l.pet_exp_change || 0, l.pet_health_change || 0, l.created_at]
        )
      }

      // Import tasks
      for (const t of importData.data.tasks || []) {
        database.run(
          'INSERT OR REPLACE INTO tasks (id, title, description, category, points, created_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [t.id, t.title, t.description || '', t.category || 'homework', t.points || 3, t.created_at || new Date().toISOString(), t.is_active ?? 1]
        )
      }

      // Import task completions
      for (const tc of importData.data.taskCompletions || []) {
        database.run(
          'INSERT OR REPLACE INTO task_completions (id, task_id, student_id, completed_at) VALUES (?, ?, ?, ?)',
          [tc.id, tc.task_id, tc.student_id, tc.completed_at || new Date().toISOString()]
        )
      }

      // Import diaries
      for (const d of importData.data.diaries || []) {
        database.run(
          'INSERT OR REPLACE INTO diaries (id, date, content, created_at) VALUES (?, ?, ?, ?)',
          [d.id, d.date, d.content, d.created_at || new Date().toISOString()]
        )
      }

      // Import pet status
      if (importData.data.petStatus) {
        const ps = importData.data.petStatus
        database.run(
          `UPDATE pet_status SET
            name = ?, level = ?, exp = ?, health = ?, max_health = ?,
            stage = ?, is_sick = ?, sick_progress = ?, sick_required = ?,
            total_positive_count = ?, total_negative_count = ?,
            ai_bubble_threshold = ?, ai_bubble_counter = ?,
            updated_at = ?
          WHERE id = 1`,
          [ps.name, ps.level, ps.exp, ps.health, ps.max_health,
           ps.stage, ps.is_sick, ps.sick_progress, ps.sick_required,
           ps.total_positive_count, ps.total_negative_count,
           ps.ai_bubble_threshold, ps.ai_bubble_counter, ps.updated_at]
        )
      }

      // Import settings
      for (const s of importData.data.settings || []) {
        database.run(
          'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
          [s.key, s.value]
        )
      }

      // Import rewards
      for (const r of importData.data.rewards || []) {
        database.run(
          'INSERT OR REPLACE INTO rewards (id, name, description, required_level, is_unlocked, is_claimed, claimed_at, claim_note, unlock_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [r.id, r.name, r.description, r.required_level, r.is_unlocked || 0, r.is_claimed || 0, r.claimed_at || null, r.claim_note || '', r.unlock_date || null, r.created_at || new Date().toISOString()]
        )
      }

      // Import reward claim logs
      for (const log of importData.data.rewardClaimLogs || []) {
        database.run(
          'INSERT OR REPLACE INTO reward_claim_logs (id, reward_id, reward_name, claimed_at, note) VALUES (?, ?, ?, ?, ?)',
          [log.id, log.reward_id, log.reward_name, log.claimed_at || new Date().toISOString(), log.note || '']
        )
      }

      // Save database to disk
      const data = database.export()
      fs.writeFileSync(path.join(app.getPath('userData'), 'class-ocpet.db'), Buffer.from(data))

      return { success: true }
    } catch (e) {
      return { success: false, error: String(e) }
    }
  })

  // Save custom pet asset
  ipcMain.handle('files:saveAsset', (_event, stage: string, state: string, sourcePath: string) => {
    const assetsDir = getAssetsDir()
    const ext = path.extname(sourcePath)
    const destPath = path.join(assetsDir, `pet_${stage}_${state}${ext}`)

    fs.copyFileSync(sourcePath, destPath)

    const assetType = assetTypeForPath(destPath)

    const database = getDatabase()
    database.run(
      'UPDATE asset_mappings SET asset_type = ?, asset_path = ? WHERE stage = ? AND state = ?',
      [assetType, destPath, stage, state]
    )
    saveDatabase()

    return { success: true, path: destPath, type: assetType }
  })

  // Get asset path
  ipcMain.handle('files:getAssetPath', (_event, stage: string, state: string) => {
    const database = getDatabase()
    const stmt = database.prepare(
      'SELECT * FROM asset_mappings WHERE stage = ? AND state = ?'
    )
    stmt.bind([stage, state])

    const row = stmt.step() ? stmt.getAsObject() : null
    const mapping = row as { asset_type: string; asset_path: string | null; emoji_fallback: string } | null
    stmt.free()

    if (!mapping) {
      return { type: 'emoji', value: '🐱' }
    }

    if (mapping.asset_type !== 'emoji' && mapping.asset_path && fs.existsSync(mapping.asset_path)) {
      return { type: mapping.asset_type, value: mapping.asset_path }
    }

    return { type: 'emoji', value: mapping.emoji_fallback }
  })

  // Reset asset
  ipcMain.handle('files:resetAsset', (_event, stage: string, state: string) => {
    const database = getDatabase()
    database.run(
      'UPDATE asset_mappings SET asset_type = \'emoji\', asset_path = NULL WHERE stage = ? AND state = ?',
      [stage, state]
    )
    saveDatabase()
    return { success: true }
  })

  ipcMain.handle('files:applyPetPreset', (_event, presetId: string) => {
    const safeId = sanitizePresetId(presetId)
    const fallbackPath = getPresetAssetPath(safeId, 'adult', 'normal')
    if (!fallbackPath) {
      return { success: false, error: '未找到内置班宠素材' }
    }

    const assetsDir = getAssetsDir()
    const database = getDatabase()
    const copiedPaths: string[] = []
    for (const stage of PRESET_STAGES) {
      for (const state of PRESET_STATES) {
        const sourcePath = getPresetAssetPath(safeId, stage, state, false)
          || getPresetAssetPath(safeId, stage, 'normal', false)
          || fallbackPath
        const ext = path.extname(sourcePath) || '.png'
        const destPath = path.join(assetsDir, `pet_preset_${safeId}_${stage}_${state}${ext}`)
        fs.copyFileSync(sourcePath, destPath)
        copiedPaths.push(destPath)
        database.run(
          'UPDATE asset_mappings SET asset_type = ?, asset_path = ? WHERE stage = ? AND state = ?',
          [assetTypeForPath(destPath), destPath, stage, state]
        )
      }
    }
    database.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', ['pet_preset_id', safeId])
    saveDatabase()

    return { success: true, path: copiedPaths[0] || fallbackPath }
  })

  // Get backup path
  ipcMain.handle('files:getBackupPath', () => {
    return getBackupDir()
  })

  // Read file as data URL (for local images)
  ipcMain.handle('files:readAsDataUrl', (_event, filePath: string) => {
    try {
      if (!fs.existsSync(filePath)) {
        return { success: false, error: '文件不存在' }
      }
      const data = fs.readFileSync(filePath)
      const ext = path.extname(filePath).toLowerCase()
      const mimeMap: Record<string, string> = {
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
        '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp',
        '.mp4': 'video/mp4', '.webm': 'video/webm',
      }
      const mime = mimeMap[ext] || 'application/octet-stream'
      const base64 = data.toString('base64')
      return { success: true, dataUrl: `data:${mime};base64,${base64}` }
    } catch (e) {
      return { success: false, error: String(e) }
    }
  })

  // Auto backup
  ipcMain.handle('files:autoBackup', () => {
    const database = getDatabase()
    const backupDir = getBackupDir()

    const allData = (table: string) => {
      const stmt = database.prepare(`SELECT * FROM ${table}`)
      const results: unknown[] = []
      while (stmt.step()) results.push(stmt.getAsObject())
      stmt.free()
      return results
    }

    const backupData = {
      version: '3.0.2',
      exportedAt: new Date().toISOString(),
      data: {
        students: allData('students'),
        scoringLogs: allData('scoring_logs'),
        petStatus: allData('pet_status')[0] || null,
        settings: allData('settings'),
        behaviorCards: allData('behavior_cards'),
        rewards: allData('rewards'),
        rewardClaimLogs: allData('reward_claim_logs'),
        tasks: allData('tasks'),
        taskCompletions: allData('task_completions'),
        diaries: allData('diaries'),
      },
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupPath = path.join(backupDir, `auto-backup-${timestamp}.json`)
    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2), 'utf-8')

    // Keep last 10
    const files = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('auto-backup-'))
      .sort()
      .reverse()
    for (const file of files.slice(10)) {
      fs.unlinkSync(path.join(backupDir, file))
    }

    return { success: true, path: backupPath }
  })
}
