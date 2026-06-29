import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from 'sql.js'
import { app, ipcMain } from 'electron'
import path from 'path'
import fs from 'fs'

let SQL: SqlJsStatic | null = null
let db: SqlJsDatabase | null = null
const DB_PATH: string = path.join(app.getPath('userData'), 'class-ocpet.db')
const SOUND_EVENTS = [
  'score_positive', 'score_negative', 'level_up', 'evolve', 'sick', 'heal', 'click', 'daily',
  'ceremony_applause', 'ceremony_fireworks', 'ceremony_star_rain', 'ceremony_drumroll', 'ceremony_confetti',
]

function getDbPath(): string {
  return DB_PATH
}

export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized')
  }
  return db
}

function saveDatabase(): void {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(getDbPath(), buffer)
}

export { saveDatabase }

export async function initDatabase(): Promise<void> {
  SQL = await initSqlJs()

  // Load existing database or create new
  if (fs.existsSync(getDbPath())) {
    const fileBuffer = fs.readFileSync(getDbPath())
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON')

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      total_points INTEGER DEFAULT 0,
      birthday TEXT DEFAULT NULL,
      group_name TEXT DEFAULT '',
      avatar_path TEXT DEFAULT NULL,   -- 自定义头像路径
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS scoring_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      behavior_name TEXT NOT NULL,
      behavior_category TEXT NOT NULL,
      action_group_id TEXT DEFAULT NULL,
      points INTEGER NOT NULL,
      pet_exp_change INTEGER DEFAULT 0,
      pet_health_change INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (student_id) REFERENCES students(id)
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS pet_status (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT DEFAULT '小神兽',
      level INTEGER DEFAULT 1,
      exp INTEGER DEFAULT 0,
      health INTEGER DEFAULT 100,
      max_health INTEGER DEFAULT 100,
      stage TEXT DEFAULT 'egg',
      is_sick INTEGER DEFAULT 0,
      sick_progress INTEGER DEFAULT 0,
      sick_required INTEGER DEFAULT 5,
      total_positive_count INTEGER DEFAULT 0,
      total_negative_count INTEGER DEFAULT 0,
      ai_bubble_threshold INTEGER DEFAULT 10,
      ai_bubble_counter INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // Insert default pet status
  const existing = db.exec('SELECT id FROM pet_status WHERE id = 1')
  if (existing.length === 0 || existing[0].values.length === 0) {
    db.run('INSERT INTO pet_status (id) VALUES (1)')
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)

  // Seed default settings
  const defaultSettings: Record<string, string> = {
    'class_name': '我的班级',
    'teacher_name': '班主任',
    'pet_name': '小神兽',
    'ai_api_key': '',
    'ai_api_base_url': 'https://api.deepseek.com',
    'ai_system_prompt': '你是一只班级共养的神兽宠物，性格超可爱、亲和力极高。你喜欢用小学适龄的幽默方式夸赞孩子们，给他们提供情绪价值。你的语言活泼可爱，充满正能量。',
    'ai_enabled': 'false',
    'sound_enabled': 'true',
    'sound_volume': '0.7',
    'exp_per_positive': '5',
    'health_loss_per_negative': '2',
    'evolution_thresholds': '{"egg_to_child": 6, "child_to_adult": 16}',
    'exp_per_level_base': '50',
    'exp_per_level_multiplier': '1.5',
    'birthday_blessing_enabled': 'true',
    'birthday_blessing_mode': 'random',
    'birthday_blessing_time': '08:00',
    'birthday_blessing_template': '祝{name}同学生日快乐！愿你今天被好运和笑容包围！',
    'announcement_enabled': 'false',
    'announcement_text': '',
    'announcement_speed': '28',
    'app_mode': 'class',
    'screen_locked': 'false',
    'last_backup_date': '',
    'low_health_protection': 'true',
    'pet_window_x': '',
    'pet_window_y': '',
    'pet_window_scale': '1',
    'pet_preset_id': '',
    'challenge_title': '今日全班挑战',
    'challenge_target': '10',
    'challenge_unit': '次闪光行为',
    'challenge_behavior': '',
    'challenge_auto_ceremony': 'true',
    'challenge_ceremony_variant': 'confetti',
    'challenge_celebrated_signature': '',
    'challenge_confetti_default_migrated': 'true',
  }

  for (const [key, value] of Object.entries(defaultSettings)) {
    db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [key, value])
  }

  const confettiMigration = db.exec("SELECT value FROM settings WHERE key = 'challenge_confetti_default_migrated'")
  if (confettiMigration.length === 0 || confettiMigration[0].values.length === 0) {
    db.run("UPDATE settings SET value = 'confetti' WHERE key = 'challenge_ceremony_variant' AND value = 'applause'")
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('challenge_confetti_default_migrated', 'true')")
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS behavior_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      points INTEGER NOT NULL,
      icon TEXT DEFAULT '⭐',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  // Seed behavior cards if empty
  const cardCount = db.exec('SELECT COUNT(*) as count FROM behavior_cards')
  const count = cardCount[0]?.values[0]?.[0] as number | undefined
  if (!count || count === 0) {
    seedBehaviorCards()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      required_level INTEGER NOT NULL,
      is_unlocked INTEGER DEFAULT 0,
      is_claimed INTEGER DEFAULT 0,
      unlock_date TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS asset_mappings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stage TEXT NOT NULL,
      state TEXT NOT NULL,
      asset_type TEXT NOT NULL DEFAULT 'emoji',
      asset_path TEXT,
      emoji_fallback TEXT NOT NULL,
      UNIQUE(stage, state)
    )
  `)

  // Seed asset mappings
  const assetCount = db.exec('SELECT COUNT(*) as count FROM asset_mappings')
  const aCount = assetCount[0]?.values[0]?.[0] as number | undefined
  if (!aCount || aCount === 0) {
    seedAssetMappings()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS sound_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL UNIQUE,
      asset_type TEXT NOT NULL DEFAULT 'synthetic',
      asset_path TEXT
    )
  `)

  // Seed sound assets
  const soundCount = db.exec('SELECT COUNT(*) as count FROM sound_assets')
  const sCount = soundCount[0]?.values[0]?.[0] as number | undefined
  if (!sCount || sCount === 0) {
    seedSoundAssets()
  }
  ensureSoundAssets()

  // --- Migrations: add missing columns/tables for existing databases ---
  try {
    db.run('ALTER TABLE students ADD COLUMN avatar_path TEXT DEFAULT NULL')
  } catch { /* column already exists */ }
  try {
    db.run('ALTER TABLE students ADD COLUMN birthday TEXT DEFAULT NULL')
  } catch { /* column already exists */ }
  try {
    db.run("ALTER TABLE students ADD COLUMN group_name TEXT DEFAULT ''")
  } catch { /* column already exists */ }
  try {
    db.run('ALTER TABLE scoring_logs ADD COLUMN action_group_id TEXT DEFAULT NULL')
  } catch { /* column already exists */ }
  try {
    db.run('ALTER TABLE rewards ADD COLUMN is_claimed INTEGER DEFAULT 0')
  } catch { /* column already exists */ }
  try {
    db.run('ALTER TABLE rewards ADD COLUMN claimed_at TEXT DEFAULT NULL')
  } catch { /* column already exists */ }
  try {
    db.run("ALTER TABLE rewards ADD COLUMN claim_note TEXT DEFAULT ''")
  } catch { /* column already exists */ }

  // Recalculate all total_points from scoring_logs
  db.run(`
    UPDATE students SET total_points = COALESCE(
      (SELECT SUM(points) FROM scoring_logs WHERE scoring_logs.student_id = students.id), 0
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'homework',
      points INTEGER DEFAULT 3,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      is_active INTEGER DEFAULT 1
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS task_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      completed_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (task_id) REFERENCES tasks(id),
      FOREIGN KEY (student_id) REFERENCES students(id)
    )
  `)
  // --- End migrations ---

  // Diaries table (always create if not exists)
  db.run(`
    CREATE TABLE IF NOT EXISTS diaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `)

  db.run(`
    CREATE TABLE IF NOT EXISTS reward_claim_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reward_id INTEGER NOT NULL,
      reward_name TEXT NOT NULL,
      claimed_at TEXT DEFAULT (datetime('now', 'localtime')),
      note TEXT DEFAULT '',
      FOREIGN KEY (reward_id) REFERENCES rewards(id)
    )
  `)

  const rewardCount = db.exec('SELECT COUNT(*) as count FROM rewards')
  const rCount = rewardCount[0]?.values[0]?.[0] as number | undefined
  if (!rCount || rCount === 0) {
    seedRewards()
  }

  // Save initial database
  saveDatabase()
}

function seedRewards(): void {
  if (!db) return

  const rewards = [
    { name: '十分钟自由阅读', description: '全班获得一次安静自由阅读时间。', level: 3 },
    { name: '本周电影片段', description: '周五观看一次教师精选教育短片或电影片段。', level: 6 },
    { name: '神兽庆功会', description: '全班获得一次小型班会庆祝活动。', level: 10 },
  ]

  for (const reward of rewards) {
    db.run(
      'INSERT INTO rewards (name, description, required_level) VALUES (?, ?, ?)',
      [reward.name, reward.description, reward.level]
    )
  }
}

function seedBehaviorCards(): void {
  if (!db) return

  const cards = [
    { name: '见人问声好', category: 'habits', points: 2, icon: '👋', order: 1 },
    { name: '走路靠右行', category: 'habits', points: 2, icon: '🚶', order: 2 },
    { name: '清洁自己做', category: 'habits', points: 3, icon: '🧹', order: 3 },
    { name: '饭菜吃干净', category: 'habits', points: 3, icon: '🍽️', order: 4 },
    { name: '写字姿势正', category: 'habits', points: 2, icon: '✍️', order: 5 },
    { name: '做操有精神', category: 'habits', points: 2, icon: '💪', order: 6 },
    { name: '每天勤读书', category: 'habits', points: 3, icon: '📖', order: 7 },
    { name: '主动常提问', category: 'habits', points: 3, icon: '🙋', order: 8 },
    { name: '诚实', category: 'character', points: 5, icon: '🤝', order: 9 },
    { name: '担当', category: 'character', points: 5, icon: '🛡️', order: 10 },
    { name: '负责', category: 'character', points: 5, icon: '✅', order: 11 },
    { name: '分享', category: 'character', points: 4, icon: '🎁', order: 12 },
    { name: '友爱', category: 'character', points: 4, icon: '💕', order: 13 },
    { name: '善良', category: 'character', points: 5, icon: '🌟', order: 14 },
    { name: '上进', category: 'character', points: 4, icon: '📈', order: 15 },
    { name: '勤奋', category: 'character', points: 4, icon: '🔥', order: 16 },
    { name: '自信', category: 'character', points: 4, icon: '✨', order: 17 },
    { name: '情商', category: 'character', points: 3, icon: '🧠', order: 18 },
    { name: '上课讲话', category: 'habits', points: -1, icon: '🗣️', order: 19 },
    { name: '未完成作业', category: 'habits', points: -2, icon: '📝', order: 20 },
    { name: '课间打闹', category: 'habits', points: -1, icon: '😤', order: 21 },
    { name: '乱扔垃圾', category: 'habits', points: -1, icon: '🗑️', order: 22 },
    { name: '迟到早退', category: 'habits', points: -1, icon: '⏰', order: 23 },
    { name: '上课走神', category: 'habits', points: -1, icon: '😶', order: 24 },
    { name: '不排队', category: 'habits', points: -1, icon: '🚶‍♂️', order: 25 },
    { name: '忘带学具', category: 'habits', points: -1, icon: '🎒', order: 26 },
    { name: '不诚实', category: 'character', points: -3, icon: '😔', order: 27 },
    { name: '不尊重他人', category: 'character', points: -3, icon: '💔', order: 28 },
    { name: '说脏话', category: 'character', points: -2, icon: '🤬', order: 29 },
    { name: '欺负同学', category: 'character', points: -3, icon: '👎', order: 30 },
    { name: '破坏公物', category: 'character', points: -3, icon: '🔨', order: 31 },
    { name: '抄袭作弊', category: 'character', points: -3, icon: '📋', order: 32 },
  ]

  for (const card of cards) {
    db.run(
      'INSERT INTO behavior_cards (name, category, points, icon, sort_order) VALUES (?, ?, ?, ?, ?)',
      [card.name, card.category, card.points, card.icon, card.order]
    )
  }
}

function seedAssetMappings(): void {
  if (!db) return

  const mappings = [
    { stage: 'egg', state: 'normal', emoji: '🥚' },
    { stage: 'egg', state: 'happy', emoji: '🥚' },
    { stage: 'egg', state: 'sick', emoji: '🥚' },
    { stage: 'egg', state: 'evolving', emoji: '✨' },
    { stage: 'child', state: 'normal', emoji: '🐣' },
    { stage: 'child', state: 'happy', emoji: '🐣' },
    { stage: 'child', state: 'sick', emoji: '🐣' },
    { stage: 'child', state: 'evolving', emoji: '✨' },
    { stage: 'adult', state: 'normal', emoji: '🐱' },
    { stage: 'adult', state: 'happy', emoji: '🐱' },
    { stage: 'adult', state: 'sick', emoji: '🐱' },
    { stage: 'adult', state: 'evolving', emoji: '✨' },
  ]

  for (const m of mappings) {
    db.run(
      'INSERT OR REPLACE INTO asset_mappings (stage, state, asset_type, emoji_fallback) VALUES (?, ?, ?, ?)',
      [m.stage, m.state, 'emoji', m.emoji]
    )
  }
}

function seedSoundAssets(): void {
  if (!db) return

  for (const event of SOUND_EVENTS) {
    db.run(
      'INSERT OR REPLACE INTO sound_assets (event_name, asset_type) VALUES (?, ?)',
      [event, 'synthetic']
    )
  }
}

function ensureSoundAssets(): void {
  if (!db) return
  for (const event of SOUND_EVENTS) {
    db.run(
      'INSERT OR IGNORE INTO sound_assets (event_name, asset_type) VALUES (?, ?)',
      [event, 'synthetic']
    )
  }
}

// Convert sql.js results to plain objects
function rowsToObjects(columns: string[], rows: unknown[][]): Record<string, unknown>[] {
  return rows.map(row => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return obj
  })
}

// Register IPC handlers
export function registerDatabaseHandlers(): void {
  ipcMain.handle('db:query', (_event, sql: string, params?: unknown[]) => {
    const database = getDatabase()
    const stmt = database.prepare(sql)
    if (params) stmt.bind(params as unknown[])
    const results: unknown[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    saveDatabase()
    return results
  })

  ipcMain.handle('db:run', (_event, sql: string, params?: unknown[]) => {
    const database = getDatabase()
    database.run(sql, params as unknown[])
    const changes = database.getRowsModified()
    saveDatabase()
    return { changes, lastInsertRowid: 0 }
  })

  ipcMain.handle('db:get', (_event, sql: string, params?: unknown[]) => {
    const database = getDatabase()
    const stmt = database.prepare(sql)
    if (params) stmt.bind(params as unknown[])
    let result = null
    if (stmt.step()) {
      result = stmt.getAsObject()
    }
    stmt.free()
    return result
  })

  ipcMain.handle('db:all', (_event, sql: string, params?: unknown[]) => {
    const database = getDatabase()
    const stmt = database.prepare(sql)
    if (params) stmt.bind(params as unknown[])
    const results: unknown[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    return results
  })
}
