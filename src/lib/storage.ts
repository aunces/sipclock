import type { DayState, ExtraDrink, PersistedData, Settings } from '../types'

export const STORAGE_KEY = 'sipclock:v1'

export const DEFAULT_SETTINGS: Settings = {
  workStart: '09:00',
  workEnd: '18:00',
  lunchStart: '12:00',
  lunchEnd: '13:00',
  includeLunch: false,
  mode: 'interval',
  intervalMinutes: 60,
  reminderIntervalMinutes: 5,
  morningCount: 4,
  afternoonCount: 5,
  totalAmount: 1100,
  extras: [],
}

export function localDate(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function emptyDay(): DayState {
  return { date: localDate(), checkedIds: [], consumedExtraIds: [], notifiedAt: {} }
}

function isExtraDrink(value: unknown): value is ExtraDrink {
  if (!value || typeof value !== 'object') return false
  const extra = value as Partial<ExtraDrink>
  return typeof extra.id === 'string' && typeof extra.name === 'string' &&
    typeof extra.amount === 'number' && Number.isFinite(extra.amount)
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function notifiedAtMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: Record<string, number> = {}
  for (const [id, at] of Object.entries(value)) {
    if (typeof at === 'number' && Number.isFinite(at)) result[id] = at
  }
  return result
}

function normalizeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeSettings(value: unknown): Settings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SETTINGS }
  const raw = value as Partial<Settings>
  const totalAmount = normalizeNumber(raw.totalAmount, DEFAULT_SETTINGS.totalAmount)
  return {
    workStart: typeof raw.workStart === 'string' ? raw.workStart : DEFAULT_SETTINGS.workStart,
    workEnd: typeof raw.workEnd === 'string' ? raw.workEnd : DEFAULT_SETTINGS.workEnd,
    lunchStart: typeof raw.lunchStart === 'string' ? raw.lunchStart : DEFAULT_SETTINGS.lunchStart,
    lunchEnd: typeof raw.lunchEnd === 'string' ? raw.lunchEnd : DEFAULT_SETTINGS.lunchEnd,
    includeLunch: typeof raw.includeLunch === 'boolean' ? raw.includeLunch : DEFAULT_SETTINGS.includeLunch,
    mode: raw.mode === 'interval' || raw.mode === 'count' ? raw.mode : DEFAULT_SETTINGS.mode,
    intervalMinutes: normalizeNumber(raw.intervalMinutes, DEFAULT_SETTINGS.intervalMinutes),
    reminderIntervalMinutes: normalizeNumber(raw.reminderIntervalMinutes, DEFAULT_SETTINGS.reminderIntervalMinutes),
    morningCount: normalizeNumber(raw.morningCount, DEFAULT_SETTINGS.morningCount),
    afternoonCount: normalizeNumber(raw.afternoonCount, DEFAULT_SETTINGS.afternoonCount),
    totalAmount: totalAmount > 0 ? totalAmount : DEFAULT_SETTINGS.totalAmount,
    extras: Array.isArray(raw.extras) ? raw.extras.filter(isExtraDrink) : [],
  }
}

export function loadData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedData>
      const saved = parsed.day
      const today = localDate()
      const day: DayState = saved && saved.date === today
        ? {
            date: today,
            checkedIds: stringArray(saved.checkedIds),
            consumedExtraIds: stringArray(saved.consumedExtraIds),
            notifiedAt: notifiedAtMap(saved.notifiedAt),
          }
        : emptyDay()
      return { settings: normalizeSettings(parsed.settings), day }
    }
  } catch {
    // 隐私模式或数据损坏时回退到默认值
  }
  return { settings: { ...DEFAULT_SETTINGS }, day: emptyDay() }
}

export function saveData(data: PersistedData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 存储不可用时静默失败，不影响使用
  }
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
