import { useEffect, useMemo, useState } from 'react'
import ExtraPanel from './components/ExtraPanel'
import Header from './components/Header'
import Reminder from './components/Reminder'
import SettingsPanel from './components/SettingsPanel'
import Timeline from './components/Timeline'
import { useReminder } from './lib/reminder'
import { buildSegments, bottleWater, extrasWater, perCheckAmount, validateSettings } from './lib/time'
import { createId, emptyDay, loadData, localDate, saveData } from './lib/storage'
import type { PersistedData, Settings } from './types'

export default function App() {
  const [data, setData] = useState<PersistedData>(() => loadData())
  const { settings, day } = data

  useEffect(() => {
    saveData(data)
  }, [data])

  useEffect(() => {
    const checkDate = () => {
      const today = localDate()
      setData((previous) => (previous.day.date === today ? previous : { ...previous, day: emptyDay() }))
    }
    const timer = window.setInterval(checkDate, 30_000)
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [])

  const validation = useMemo(() => validateSettings(settings), [settings])
  const segments = useMemo(() => (validation.valid ? buildSegments(settings) : []), [settings, validation.valid])
  // 设置变化后，已失效的打卡点不应计入总量；这里派生有效列表而不改动已保存的原始数据。
  const checkedIds = useMemo(() => {
    const validIds = new Set(segments.flatMap((segment) => segment.points.map((point) => point.id)))
    return day.checkedIds.filter((id) => validIds.has(id))
  }, [day.checkedIds, segments])
  const pointCount = useMemo(() => segments.reduce((sum, segment) => sum + segment.points.length, 0), [segments])
  const perCheck = useMemo(() => perCheckAmount(settings.totalAmount, pointCount), [settings.totalAmount, pointCount])
  const bottleTotal = useMemo(() => bottleWater(checkedIds.length, perCheck, settings.totalAmount), [checkedIds, perCheck, settings.totalAmount])
  const extrasTotal = useMemo(() => extrasWater(day, settings), [day, settings])
  const intakeTotal = bottleTotal + extrasTotal

  const toggleCheck = (id: string) => {
    setData((previous) => ({
      ...previous,
      day: {
        ...previous.day,
        checkedIds: previous.day.checkedIds.includes(id)
          ? previous.day.checkedIds.filter((item) => item !== id)
          : [...previous.day.checkedIds, id],
      },
    }))
  }
  const cancelCheck = (id: string) => {
    setData((previous) => ({
      ...previous,
      day: {
        ...previous.day,
        checkedIds: previous.day.checkedIds.filter((item) => item !== id),
      },
    }))
  }
  const checkIn = (id: string) => {
    setData((previous) => (previous.day.checkedIds.includes(id) ? previous : {
      ...previous,
      day: {
        ...previous.day,
        checkedIds: [...previous.day.checkedIds, id],
      },
    }))
  }
  const markNotified = (id: string, at: number) => {
    setData((previous) => ({
      ...previous,
      day: {
        ...previous.day,
        notifiedAt: { ...previous.day.notifiedAt, [id]: at },
      },
    }))
  }
  const reminder = useReminder({
    segments,
    day,
    settings,
    perCheck,
    onMarkReminded: markNotified,
    onCheckIn: checkIn,
  })
  const toggleExtra = (id: string) => {
    setData((previous) => ({
      ...previous,
      day: {
        ...previous.day,
        consumedExtraIds: previous.day.consumedExtraIds.includes(id)
          ? previous.day.consumedExtraIds.filter((item) => item !== id)
          : [...previous.day.consumedExtraIds, id],
      },
    }))
  }
  const cancelExtra = (id: string) => {
    setData((previous) => ({
      ...previous,
      day: {
        ...previous.day,
        consumedExtraIds: previous.day.consumedExtraIds.filter((item) => item !== id),
      },
    }))
  }
  const updateSettings = (patch: Partial<Settings>) => {
    setData((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }))
  }
  const addExtra = (name: string, amount: number) => {
    setData((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        extras: [...previous.settings.extras, { id: createId(), name, amount }],
      },
    }))
  }
  const removeExtra = (id: string) => {
    setData((previous) => ({
      ...previous,
      settings: { ...previous.settings, extras: previous.settings.extras.filter((extra) => extra.id !== id) },
      day: { ...previous.day, consumedExtraIds: previous.day.consumedExtraIds.filter((item) => item !== id) },
    }))
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-slate-50 px-4 py-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <Header
          bottleTotal={bottleTotal}
          totalAmount={settings.totalAmount}
          extrasTotal={extrasTotal}
          intakeTotal={intakeTotal}
          date={day.date}
        />
        <Timeline
          segments={segments}
          checkedIds={checkedIds}
          onToggle={toggleCheck}
          onCancel={cancelCheck}
          message={validation.message}
        />
        <ExtraPanel
          extras={settings.extras}
          consumedIds={day.consumedExtraIds}
          onToggle={toggleExtra}
          onCancel={cancelExtra}
        />
        <SettingsPanel
          settings={settings}
          onChange={updateSettings}
          onAddExtra={addExtra}
          onRemoveExtra={removeExtra}
          message={validation.message}
          pointCount={pointCount}
          perCheck={perCheck}
          permission={reminder.permission}
          onRequestPermission={reminder.askPermission}
          onTestNotification={reminder.testNotification}
        />
      </div>
      <Reminder
        toast={reminder.toast}
        onCheckIn={reminder.toast?.isTest ? reminder.confirmTest : reminder.checkInFromToast}
        onClose={reminder.closeToast}
      />
    </main>
  )
}
