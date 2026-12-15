import { useEffect, useRef, useState } from 'react'
import type { CheckPoint, DayState, Segment, Settings } from '../types'
import { localDate } from './storage'
import { formatPerCheck, parseTime, validateSettings } from './time'

export type ReminderPermission = NotificationPermission | 'unsupported'

export interface ReminderToast {
  kind: 'reminder' | 'confirmed'
  point: CheckPoint
  message: string
}

interface UseReminderOptions {
  segments: Segment[]
  day: DayState
  settings: Settings
  perCheck: number
  onMarkReminded: (id: string, at: number) => void
  onCheckIn: (id: string) => void
}

const CHECK_INTERVAL_MS = 20_000

export function getNotificationPermission(): ReminderPermission {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

export async function requestNotificationPermission(): Promise<ReminderPermission> {
  if (typeof Notification === 'undefined') return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

export function shouldRemind(point: CheckPoint, day: DayState, settings: Settings, now: Date): boolean {
  if (day.date !== localDate(now)) return false
  const pointMinutes = parseTime(point.time)
  const workEnd = parseTime(settings.workEnd)
  if (pointMinutes === null || workEnd === null) return false
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  if (nowMinutes < pointMinutes || nowMinutes > workEnd) return false
  if (day.checkedIds.includes(point.id)) return false
  if (!Number.isInteger(settings.reminderIntervalMinutes) || settings.reminderIntervalMinutes < 1) return false
  const last = day.notifiedAt[point.id]
  const intervalMs = settings.reminderIntervalMinutes * 60_000
  return typeof last !== 'number' || !Number.isFinite(last) || now.getTime() - last >= intervalMs
}

function reminderBody(point: CheckPoint, perCheck: number): string {
  return `${point.time} 该喝水了，记得喝 ${formatPerCheck(perCheck)}`
}

type NotificationWithActionsOptions = NotificationOptions & {
  actions: { action: string; title: string }[]
}

function sendSystemNotification(point: CheckPoint, perCheck: number, onCheckIn: (id: string) => void): void {
  const options: NotificationWithActionsOptions = {
    body: reminderBody(point, perCheck),
    tag: point.id,
    actions: [{ action: 'checkin', title: '立即打卡' }],
  }
  const notification = new Notification('水刻 · 该喝水了', options)
  notification.onclick = () => {
    window.focus()
    notification.close()
    onCheckIn(point.id)
  }
}

export function useReminder({ segments, day, settings, perCheck, onMarkReminded, onCheckIn }: UseReminderOptions) {
  const [permission, setPermission] = useState<ReminderPermission>(getNotificationPermission)
  const [toast, setToast] = useState<ReminderToast | null>(null)
  const latest = useRef({ segments, day, settings, perCheck, permission, onMarkReminded, onCheckIn })
  latest.current = { segments, day, settings, perCheck, permission, onMarkReminded, onCheckIn }

  const askPermission = async () => {
    const result = await requestNotificationPermission()
    setPermission(result)
  }

  useEffect(() => {
    const check = () => {
      const current = latest.current
      if (!validateSettings(current.settings).valid) return
      const now = new Date()
      const due = current.segments
        .flatMap((segment) => segment.points)
        .find((point) => shouldRemind(point, current.day, current.settings, now))
      if (!due) return
      const at = now.getTime()
      current.onMarkReminded(due.id, at)
      const body = reminderBody(due, current.perCheck)
      const confirm = (id: string) => {
        window.focus()
        current.onCheckIn(id)
        setToast({ kind: 'confirmed', point: due, message: body })
      }
      if (current.permission === 'granted') {
        try {
          sendSystemNotification(due, current.perCheck, confirm)
          return
        } catch {
          // 系统通知失败时回退到页面内提醒
        }
      }
      setToast({ kind: 'reminder', point: due, message: body })
    }
    check()
    const timer = window.setInterval(check, CHECK_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [])

  const checkInFromToast = () => {
    if (!toast) return
    window.focus()
    latest.current.onCheckIn(toast.point.id)
    setToast({ kind: 'confirmed', point: toast.point, message: toast.message })
  }
  const closeToast = () => setToast(null)

  return { permission, askPermission, toast, checkInFromToast, closeToast }
}
