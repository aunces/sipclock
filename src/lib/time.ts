import type { CheckPoint, DayState, Segment, SegmentKey, Settings } from '../types'

const MAX_POINTS = 24 * 60

export function parseTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return hour * 60 + minute
}

export function formatTime(minutes: number): string {
  const safe = Math.max(0, Math.min(MAX_POINTS, Math.round(minutes)))
  const hour = Math.floor(safe / 60)
  const minute = safe % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export interface ValidationResult {
  valid: boolean
  message: string
}

export function validateSettings(settings: Settings): ValidationResult {
  const workStart = parseTime(settings.workStart)
  const workEnd = parseTime(settings.workEnd)
  const lunchStart = parseTime(settings.lunchStart)
  const lunchEnd = parseTime(settings.lunchEnd)

  if (workStart === null || workEnd === null || lunchStart === null || lunchEnd === null) {
    return { valid: false, message: '时间格式无效，请使用 HH:mm（如 09:00）。' }
  }
  if (workStart >= workEnd) {
    return { valid: false, message: '上班结束时间必须晚于上班开始时间。' }
  }
  if (lunchStart > lunchEnd) {
    return { valid: false, message: '午休开始时间不能晚于午休结束时间。' }
  }
  if (lunchStart < workStart || lunchEnd > workEnd) {
    return { valid: false, message: '午休时段必须位于上班时段内。' }
  }
  if (!Number.isInteger(settings.intervalMinutes) || settings.intervalMinutes < 1) {
    return { valid: false, message: '打卡间隔至少为 1 分钟。' }
  }
  if (!Number.isInteger(settings.reminderIntervalMinutes) || settings.reminderIntervalMinutes < 1) {
    return { valid: false, message: '重复提醒间隔至少为 1 分钟。' }
  }
  if (!Number.isInteger(settings.morningCount) || settings.morningCount < 0 ||
      !Number.isInteger(settings.afternoonCount) || settings.afternoonCount < 0) {
    return { valid: false, message: '上午/下午打卡数量必须是非负整数。' }
  }
  if (!(settings.totalAmount > 0)) {
    return { valid: false, message: '每日携带总量必须大于 0。' }
  }
  return { valid: true, message: '' }
}

function timesInRange(start: number, end: number, step: number, count: number | null, includeEnd: boolean): number[] {
  const result: number[] = []
  if (end < start) return result
  if (count === null) {
    for (let t = start; ; t += step) {
      if (includeEnd ? t > end : t >= end) break
      result.push(t)
      if (result.length >= MAX_POINTS) break
    }
  } else {
    for (let i = 0; i < count && result.length < MAX_POINTS; i++) {
      result.push(start + ((i + 0.5) * (end - start)) / count)
    }
  }
  return result
}

export function buildSegments(settings: Settings): Segment[] {
  if (!validateSettings(settings).valid) return []
  const workStart = parseTime(settings.workStart)!
  const workEnd = parseTime(settings.workEnd)!
  const lunchStart = parseTime(settings.lunchStart)!
  const lunchEnd = parseTime(settings.lunchEnd)!
  const step = settings.intervalMinutes
  const countMode = settings.mode === 'count'

  // includeLunch=true 时上午生成区间延伸到午餐结束，午休点从这段中拆分出来：
  // 这样间隔不会在午休开始时被截断重置，下午仍从午餐结束开始，边界不重复。
  const morningEnd = settings.includeLunch ? lunchEnd : lunchStart
  const morningTimes = timesInRange(workStart, morningEnd, step, countMode ? settings.morningCount : null, false)
  // 下午包含下班时刻作为收尾打卡点（t <= end）；上午/午休用 t < end，避免与下午起点重合。
  const afternoonTimes = timesInRange(lunchEnd, workEnd, step, countMode ? settings.afternoonCount : null, true)

  const buckets: Record<SegmentKey, CheckPoint[]> = { morning: [], lunch: [], afternoon: [] }
  const seen = new Set<string>()
  const add = (time: number, segment: SegmentKey) => {
    const id = formatTime(time)
    if (seen.has(id)) return
    seen.add(id)
    buckets[segment].push({ id, time: id, segment })
  }
  for (const t of morningTimes) {
    add(t, settings.includeLunch && t >= lunchStart ? 'lunch' : 'morning')
  }
  for (const t of afternoonTimes) add(t, 'afternoon')

  const result: Segment[] = [
    { key: 'morning', label: '上午', points: buckets.morning },
    { key: 'afternoon', label: '下午', points: buckets.afternoon },
  ]
  if (settings.includeLunch) {
    result.splice(1, 0, { key: 'lunch', label: '午休', points: buckets.lunch })
  }
  return result
}

export function perCheckAmount(totalAmount: number, pointCount: number): number {
  if (!(totalAmount > 0) || pointCount <= 0) return 0
  return totalAmount / pointCount
}

export function bottleWater(checkedCount: number, perCheck: number, totalAmount: number): number {
  if (!(totalAmount > 0)) return 0
  return Math.min(totalAmount, Math.max(0, checkedCount * perCheck))
}

export function extrasWater(day: DayState, settings: Settings): number {
  return settings.extras
    .filter((extra) => day.consumedExtraIds.includes(extra.id))
    .reduce((sum, extra) => sum + extra.amount, 0)
}

export function formatPerCheck(perCheck: number): string {
  return `${perCheck.toFixed(1)}ml`
}

export function progressPercent(total: number, goal: number): number {
  if (goal <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((total / goal) * 100)))
}
