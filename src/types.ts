export type SegmentMode = 'interval' | 'count'
export type SegmentKey = 'morning' | 'lunch' | 'afternoon'

export interface ExtraDrink {
  id: string
  name: string
  amount: number
}

export interface Settings {
  workStart: string
  workEnd: string
  lunchStart: string
  lunchEnd: string
  includeLunch: boolean
  mode: SegmentMode
  intervalMinutes: number
  reminderIntervalMinutes: number
  morningCount: number
  afternoonCount: number
  totalAmount: number
  extras: ExtraDrink[]
}

export interface DayState {
  date: string
  checkedIds: string[]
  consumedExtraIds: string[]
  notifiedAt: Record<string, number>
}

export interface PersistedData {
  settings: Settings
  day: DayState
}

export interface CheckPoint {
  id: string
  time: string
  segment: SegmentKey
}

export interface Segment {
  key: SegmentKey
  label: string
  points: CheckPoint[]
}
