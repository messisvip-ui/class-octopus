import { create } from 'zustand'
import type { PetStatus, PetStage, PetState, BehaviorCard, Reward } from '../types'

interface PetStore {
  status: PetStatus | null
  currentState: PetState
  behaviorCards: BehaviorCard[]
  rewards: Reward[]
  isLoading: boolean

  loadPetStatus: () => Promise<void>
  loadBehaviorCards: () => Promise<void>
  loadRewards: () => Promise<void>
  addExp: (amount: number, studentName: string, behaviorName: string) => Promise<void>
  loseHealth: (amount: number, studentName: string, behaviorName: string) => Promise<void>
  healProgress: () => Promise<void>
  checkEvolution: () => Promise<boolean>
  setPetName: (name: string) => Promise<void>
  updateAiCounter: () => Promise<boolean> // returns true if AI bubble should trigger
}

const EXP_PER_LEVEL_BASE = 50
const EXP_PER_LEVEL_MULTIPLIER = 1.5
const EVOLUTION_THRESHOLDS = { egg_to_child: 6, child_to_adult: 16 }

function expForLevel(level: number): number {
  return Math.floor(EXP_PER_LEVEL_BASE * Math.pow(EXP_PER_LEVEL_MULTIPLIER, level - 1))
}

function determineStage(level: number): PetStage {
  if (level >= EVOLUTION_THRESHOLDS.child_to_adult) return 'adult'
  if (level >= EVOLUTION_THRESHOLDS.egg_to_child) return 'child'
  return 'egg'
}

async function unlockRewardsForLevel(level: number): Promise<void> {
  await window.electronAPI.db.run(
    `UPDATE rewards
     SET is_unlocked = 1,
         unlock_date = COALESCE(unlock_date, datetime('now', 'localtime'))
     WHERE required_level <= ? AND is_unlocked = 0`,
    [level]
  )
}

export const usePetStore = create<PetStore>((set, get) => ({
  status: null,
  currentState: 'normal',
  behaviorCards: [],
  rewards: [],
  isLoading: false,

  loadPetStatus: async () => {
    try {
      const status = await window.electronAPI.db.get(
        'SELECT * FROM pet_status WHERE id = 1'
      ) as PetStatus | undefined
      if (status) {
        const stage = determineStage(status.level)
        const state: PetState = status.is_sick ? 'sick' : 'normal'
        set({
          status: { ...status, stage },
          currentState: state,
        })
      }
    } catch (e) {
      console.error('Failed to load pet status:', e)
    }
  },

  loadBehaviorCards: async () => {
    try {
      const cards = await window.electronAPI.db.all(
        'SELECT * FROM behavior_cards WHERE is_active = 1 ORDER BY sort_order'
      ) as BehaviorCard[]
      set({ behaviorCards: cards })
    } catch (e) {
      console.error('Failed to load behavior cards:', e)
    }
  },

  loadRewards: async () => {
    try {
      const rewards = await window.electronAPI.db.all(
        'SELECT * FROM rewards ORDER BY required_level'
      ) as Reward[]
      set({ rewards })
    } catch (e) {
      console.error('Failed to load rewards:', e)
    }
  },

  addExp: async (amount, studentName, behaviorName) => {
    const { status } = get()
    if (!status) return

    const newExp = status.exp + amount
    let newLevel = status.level
    let leveledUp = false

    // Check level up
    while (newExp >= expForLevel(newLevel)) {
      newLevel++
      leveledUp = true
    }

    const newStage = determineStage(newLevel)
    const evolved = newStage !== status.stage

    await window.electronAPI.db.run(
      `UPDATE pet_status SET
        exp = ?, level = ?, stage = ?,
        total_positive_count = total_positive_count + 1,
        ai_bubble_counter = ai_bubble_counter + 1,
        updated_at = datetime('now', 'localtime')
      WHERE id = 1`,
      [newExp, newLevel, newStage]
    )

    await unlockRewardsForLevel(newLevel)

    // Log scoring
    await window.electronAPI.db.run(
      `INSERT INTO scoring_logs (student_id, behavior_name, behavior_category, points, pet_exp_change, pet_health_change)
       VALUES ((SELECT id FROM students WHERE name = ? LIMIT 1), ?, 'positive', ?, ?, 0)`,
      [studentName, behaviorName, amount, amount]
    )

    // Update student total_points
    await window.electronAPI.db.run(
      'UPDATE students SET total_points = total_points + ?, updated_at = datetime(\'now\', \'localtime\') WHERE name = ?',
      [amount, studentName]
    )

    set({
      status: {
        ...status,
        exp: newExp,
        level: newLevel,
        stage: newStage,
        total_positive_count: status.total_positive_count + 1,
        ai_bubble_counter: status.ai_bubble_counter + 1,
      },
    })

    if (leveledUp || evolved) {
      get().loadRewards()
      set({ currentState: 'evolving' })
      setTimeout(() => {
        const s = get().status
        set({ currentState: s?.is_sick ? 'sick' : 'normal' })
      }, 3000)
    }
  },

  loseHealth: async (amount, studentName, behaviorName) => {
    const { status } = get()
    if (!status) return

    const newHealth = Math.max(0, status.health - amount)
    const isNowSick = newHealth <= 0

    await window.electronAPI.db.run(
      `UPDATE pet_status SET
        health = ?,
        is_sick = ?,
        sick_progress = 0,
        total_negative_count = total_negative_count + 1,
        ai_bubble_counter = ai_bubble_counter + 1,
        updated_at = datetime('now', 'localtime')
      WHERE id = 1`,
      [newHealth, isNowSick ? 1 : 0]
    )

    // Log scoring
    await window.electronAPI.db.run(
      `INSERT INTO scoring_logs (student_id, behavior_name, behavior_category, points, pet_exp_change, pet_health_change)
       VALUES ((SELECT id FROM students WHERE name = ? LIMIT 1), ?, 'negative', ?, 0, ?)`,
      [studentName, behaviorName, -amount, -amount]
    )

    // Update student total_points
    await window.electronAPI.db.run(
      'UPDATE students SET total_points = total_points - ?, updated_at = datetime(\'now\', \'localtime\') WHERE name = ?',
      [amount, studentName]
    )

    set({
      status: {
        ...status,
        health: newHealth,
        is_sick: isNowSick ? 1 : 0,
        sick_progress: 0,
        total_negative_count: status.total_negative_count + 1,
        ai_bubble_counter: status.ai_bubble_counter + 1,
      },
      currentState: isNowSick ? 'sick' : 'normal',
    })
  },

  healProgress: async () => {
    const { status } = get()
    if (!status || !status.is_sick) return

    const newProgress = status.sick_progress + 1
    const healed = newProgress >= status.sick_required

    await window.electronAPI.db.run(
      `UPDATE pet_status SET
        sick_progress = ?,
        is_sick = ?,
        health = CASE WHEN ? THEN max_health ELSE health END,
        updated_at = datetime('now', 'localtime')
      WHERE id = 1`,
      [newProgress, healed ? 0 : 1, healed ? 1 : 0]
    )

    set({
      status: {
        ...status,
        sick_progress: newProgress,
        is_sick: healed ? 0 : 1,
        health: healed ? status.max_health : status.health,
      },
      currentState: healed ? 'happy' : 'sick',
    })

    if (healed) {
      setTimeout(() => set({ currentState: 'normal' }), 3000)
    }
  },

  checkEvolution: async () => {
    const { status } = get()
    if (!status) return false

    const expectedStage = determineStage(status.level)
    if (expectedStage !== status.stage) {
      await window.electronAPI.db.run(
        'UPDATE pet_status SET stage = ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = 1',
        [expectedStage]
      )
      set({
        status: { ...status, stage: expectedStage },
        currentState: 'evolving',
      })
      setTimeout(() => set({ currentState: 'normal' }), 3000)
      return true
    }
    return false
  },

  setPetName: async (name) => {
    await window.electronAPI.db.run(
      'UPDATE pet_status SET name = ?, updated_at = datetime(\'now\', \'localtime\') WHERE id = 1',
      [name]
    )
    const { status } = get()
    if (status) {
      set({ status: { ...status, name } })
    }
  },

  updateAiCounter: async () => {
    const { status } = get()
    if (!status) return false

    if (status.ai_bubble_counter >= status.ai_bubble_threshold) {
      // Reset counter
      await window.electronAPI.db.run(
        'UPDATE pet_status SET ai_bubble_counter = 0 WHERE id = 1'
      )
      set({
        status: { ...status, ai_bubble_counter: 0 },
      })
      return true
    }
    return false
  },
}))
