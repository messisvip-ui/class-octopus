import type { BehaviorCard, ElectronAPI, PetStatus, Reward, Student, Task } from '../types'

const names = [
  '张一诺', '李明轩', '王梓涵', '赵子墨', '陈思远', '刘雨桐', '周嘉怡', '吴浩然',
  '徐若曦', '孙晨阳', '胡安琪', '朱宇航', '高欣怡', '林子睿', '何佳宁', '郭天佑',
  '马诗涵', '罗俊熙', '梁可欣', '宋泽宇', '郑心悦', '谢博文', '韩语嫣', '唐嘉豪',
  '冯若琳', '邓皓轩', '曹安然', '彭思齐', '曾雨辰', '萧佳怡', '田景行', '董芷晴',
  '袁明哲', '潘若溪', '蔡承泽', '蒋星妍', '余浩宇', '叶舒雅', '方启航',
]

const students: Student[] = names.map((name, index) => ({
  id: index + 1,
  student_id: String(2026001 + index),
  name,
  total_points: index % 6 === 0 ? -1 : (index % 7) + (index < 6 ? 8 : 0),
  birthday: index < 2 ? new Date().toISOString().slice(0, 10) : index % 9 === 0 ? `2016-10-${String((index % 20) + 1).padStart(2, '0')}` : null,
  group_name: `第${(index % 6) + 1}组`,
  avatar_path: null,
  is_active: 1,
  created_at: '',
  updated_at: '',
}))

const behaviorCards: BehaviorCard[] = [
  ['见人问声好', 'habits', 2, '👋'], ['走路靠右行', 'habits', 2, '🚶'], ['清洁自己做', 'habits', 3, '🧹'],
  ['饭菜吃干净', 'habits', 3, '🍽️'], ['写字姿势正', 'habits', 2, '✍️'], ['做操有精神', 'habits', 2, '💪'],
  ['每天勤读书', 'habits', 3, '📖'], ['主动常提问', 'habits', 3, '🙋'], ['诚实', 'character', 5, '🤝'],
  ['担当', 'character', 5, '🛡️'], ['负责', 'character', 5, '✅'], ['分享', 'character', 4, '🎁'],
  ['友爱', 'character', 4, '💕'], ['善良', 'character', 5, '🌟'], ['上进', 'character', 4, '📈'],
  ['勤奋', 'character', 4, '🔥'], ['自信', 'character', 4, '✨'], ['情商', 'character', 3, '🧠'],
  ['上课讲话', 'habits', -1, '🗣️'], ['未完成作业', 'habits', -2, '📝'], ['课间打闹', 'habits', -1, '😤'],
  ['乱扔垃圾', 'habits', -1, '🗑️'], ['迟到早退', 'habits', -1, '⏰'], ['上课走神', 'habits', -1, '😶'],
  ['不排队', 'habits', -1, '🚶‍♂️'], ['忘带学具', 'habits', -1, '🎒'], ['不诚实', 'character', -3, '😔'],
  ['不尊重他人', 'character', -3, '💔'], ['说脏话', 'character', -2, '🤐'], ['欺负同学', 'character', -3, '👎'],
  ['破坏公物', 'character', -3, '🔨'], ['抄袭作弊', 'character', -3, '📋'],
].map(([name, category, points, icon], index) => ({
  id: index + 1,
  name: name as string,
  category: category as 'habits' | 'character',
  points: points as number,
  icon: icon as string,
  sort_order: index + 1,
  is_active: 1,
}))

const tasks: Task[] = [
  { id: 1, title: '晨读打卡', description: '', category: 'reading', points: 3, created_at: '', is_active: 1 },
  { id: 2, title: '小组清洁', description: '', category: 'service', points: 4, created_at: '', is_active: 1 },
]

const rewards: Reward[] = [
  { id: 1, name: '十分钟自由阅读', description: '全班获得一次安静自由阅读时间。', required_level: 3, is_unlocked: 1, is_claimed: 1, claimed_at: '2026-06-10 15:20:00', claim_note: '午读后兑现', unlock_date: '', created_at: '' },
  { id: 2, name: '周五电影片段', description: '观看一次教师精选教育短片。', required_level: 6, is_unlocked: 1, is_claimed: 0, claimed_at: null, claim_note: '', unlock_date: '', created_at: '' },
  { id: 3, name: '神兽庆功会', description: '全班获得一次小型庆祝活动。', required_level: 10, is_unlocked: 0, is_claimed: 0, claimed_at: null, claim_note: '', unlock_date: null, created_at: '' },
]

const rewardClaimLogs = [
  { id: 1, reward_id: 1, reward_name: '十分钟自由阅读', claimed_at: '2026-06-10 15:20:00', note: '午读后兑现' },
]

const scoringLogs = students.slice(0, 12).map((student, index) => ({
  id: index + 1,
  student_id: student.id,
  name: student.name,
  behavior_name: index % 4 === 0 ? '主动常提问' : index % 4 === 1 ? '清洁自己做' : index % 4 === 2 ? '诚实' : '上课走神',
  behavior_category: index % 4 === 3 ? 'negative' : 'positive',
  action_group_id: null,
  points: index % 4 === 3 ? -1 : 3,
  pet_exp_change: index % 4 === 3 ? 0 : 3,
  pet_health_change: index % 4 === 3 ? -1 : 0,
  created_at: `2026-06-15 ${String(8 + (index % 7)).padStart(2, '0')}:${String((index * 7) % 60).padStart(2, '0')}:00`,
}))

const petStatus: PetStatus = {
  id: 1,
  name: '星芽',
  level: 8,
  exp: 186,
  health: 92,
  max_health: 100,
  stage: 'child',
  is_sick: 0,
  sick_progress: 0,
  sick_required: 5,
  total_positive_count: 128,
  total_negative_count: 11,
  ai_bubble_threshold: 10,
  ai_bubble_counter: 5,
  updated_at: '',
}

const settings = new Map<string, string>([
  ['class_name', '三年级一班 神兽养成'],
  ['teacher_name', '林老师'],
  ['pet_name', '星芽'],
  ['ai_enabled', 'false'],
  ['ai_api_key', ''],
  ['ai_api_base_url', 'https://api.deepseek.com'],
  ['ai_system_prompt', '你是一只班级共养的神兽宠物，性格超可爱、亲和力极高。'],
  ['sound_enabled', 'true'],
  ['sound_volume', '0.7'],
  ['bg_opacity', '0.3'],
  ['pet_scale', '1.55'],
  ['birthday_blessing_enabled', 'true'],
  ['birthday_blessing_mode', 'random'],
  ['birthday_blessing_time', '08:00'],
  ['birthday_blessing_template', '祝{name}同学生日快乐！愿你今天被好运和笑容包围！'],
  ['announcement_enabled', 'true'],
  ['announcement_text', '今天第三节课后请各小组整理书包柜，值日生记得检查讲台。'],
  ['announcement_speed', '28'],
  ['app_mode', 'class'],
  ['screen_locked', 'false'],
  ['last_backup_date', '2026-06-12'],
  ['low_health_protection', 'true'],
  ['pet_window_x', '860'],
  ['pet_window_y', '96'],
  ['pet_window_scale', '1'],
  ['pet_preset_id', ''],
  ['challenge_title', '今日全班挑战'],
  ['challenge_target', '10'],
  ['challenge_unit', '次闪光行为'],
  ['challenge_behavior', ''],
  ['challenge_auto_ceremony', 'true'],
  ['challenge_ceremony_variant', 'confetti'],
  ['challenge_celebrated_signature', ''],
  ['challenge_confetti_default_migrated', 'true'],
])

function settingsRows() {
  return Array.from(settings.entries()).map(([key, value]) => ({ key, value }))
}

function assetRows() {
  return ['egg', 'child', 'adult'].flatMap(stage =>
    ['normal', 'happy', 'sick', 'evolving'].map((state, index) => ({
      id: `${stage}-${state}`,
      stage,
      state,
      asset_type: 'emoji',
      asset_path: null,
      emoji_fallback: index === 3 ? '✨' : stage === 'egg' ? '🥚' : stage === 'child' ? '🐣' : '🐱',
    }))
  )
}

export function installBrowserPreviewApi() {
  if (window.electronAPI) return

  window.electronAPI = {
    db: {
      query: async (sql: string, params?: unknown[]) => window.electronAPI.db.all(sql, params),
      run: async (sql: string, params?: unknown[]) => {
        if (sql.includes('settings') && params?.length === 2) {
          settings.set(String(params[0]), String(params[1]))
        }
        if (sql.includes('UPDATE students SET birthday') && params?.length === 2) {
          const student = students.find(s => s.id === Number(params[1]))
          if (student) student.birthday = String(params[0])
        }
        if (sql.includes('UPDATE students SET group_name') && params?.length === 2) {
          const student = students.find(s => s.id === Number(params[1]))
          if (student) student.group_name = String(params[0])
        }
        return { changes: 1, lastInsertRowid: 0 }
      },
      get: async (sql: string) => {
        if (sql.includes('pet_status')) return petStatus
        if (sql.includes("key = 'pet_scale'")) return { value: settings.get('pet_scale') || '1.35' }
        if (sql.includes('COUNT(*) as count FROM tasks')) return { count: tasks.length }
        if (sql.includes('task_completions')) return null
        return null
      },
      all: async (sql: string) => {
        if (sql.includes('reward_claim_logs')) return rewardClaimLogs
        if (sql.includes('FROM students s')) {
          return students.map((s, index) => ({
            ...s,
            positive_count: Math.max(0, 8 - (index % 8)),
            negative_count: index % 5 === 0 ? 1 : 0,
            top_positive: index % 2 ? '主动常提问' : '清洁自己做',
            top_negative: index % 5 === 0 ? '上课走神' : '',
          }))
        }
        if (sql.includes('FROM scoring_logs') && sql.includes('GROUP BY behavior_name')) {
          return [
            { behavior_name: '主动常提问', count: 4, cnt: 4 },
            { behavior_name: '清洁自己做', count: 3, cnt: 3 },
            { behavior_name: '诚实', count: 2, cnt: 2 },
          ]
        }
        if (sql.includes('COUNT(*) as count FROM scoring_logs') && sql.includes('points < 0')) return [{ count: 3 }]
        if (sql.includes('COUNT(*) as count') && sql.includes('points > 0')) return [{ count: 9 }]
        if (sql.includes('COUNT(DISTINCT date(created_at))')) return [{ count: 2 }]
        if (sql.includes('COUNT(*) as count FROM scoring_logs')) return [{ count: scoringLogs.length }]
        if (sql.includes('COALESCE(NULLIF(s.group_name')) return [{ group_name: '第1组', points: 18 }]
        if (sql.includes('SUM(l.points) as points') && sql.includes('GROUP BY s.id')) return [{ name: '张一诺', points: 8 }]
        if (sql.includes('FROM scoring_logs l')) return scoringLogs
        if (sql.includes('FROM students')) return students
        if (sql.includes('FROM behavior_cards')) return behaviorCards
        if (sql.includes('FROM settings')) return settingsRows()
        if (sql.includes('FROM asset_mappings')) return assetRows()
        if (sql.includes('FROM tasks')) return tasks
        if (sql.includes('FROM rewards')) return rewards
        if (sql.includes('FROM diaries')) return []
        return []
      },
    },
    clipboard: {
      readText: async () => '',
      parseStudentList: async () => ({ students: [], total: 0, valid: 0, errors: [] }),
    },
    audio: {
      playEffect: async () => ({ type: 'synthetic' }),
      stopAll: async () => ({ success: true }),
      setVolume: async () => ({ success: true }),
      getSounds: async () => [],
      saveSound: async () => ({ success: true }),
      resetSound: async () => ({ success: true }),
      previewSound: async () => ({ type: 'synthetic' }),
    },
    files: {
      exportData: async () => ({ success: true, path: 'browser-preview.json' }),
      importData: async () => ({ success: true }),
      saveAsset: async () => ({ success: true }),
      getAssetPath: async () => ({ type: 'emoji', value: '🐱' }),
      resetAsset: async () => ({ success: true }),
      applyPetPreset: async (presetId: string) => {
        settings.set('pet_preset_id', presetId)
        return { success: true, path: presetId }
      },
      getBackupPath: async () => '',
      readAsDataUrl: async () => ({ success: false }),
    },
    petWindow: {
      toggle: async () => {},
      onMove: () => {},
      savePosition: async () => ({ x: 860, y: 96 }),
      resize: async (scale: number) => scale,
      close: async () => {},
      onStateRequest: () => {},
    },
    app: {
      getVersion: async () => '3.0.2-preview',
      getPlatform: () => 'browser',
    },
  } as ElectronAPI
}
