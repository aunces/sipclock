import { useState, type FormEvent, type ReactNode } from 'react'
import type { ReminderPermission } from '../lib/reminder'
import { formatPerCheck } from '../lib/time'
import type { Settings } from '../types'

interface SettingsPanelProps {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
  onAddExtra: (name: string, amount: number) => void
  onRemoveExtra: (id: string) => void
  message: string
  pointCount: number
  perCheck: number
  permission: ReminderPermission
  onRequestPermission: () => void
  onTestNotification: () => void
}

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-200 disabled:bg-slate-100 disabled:text-slate-400'

const permissionText: Record<ReminderPermission, string> = {
  unsupported: '未开启（浏览器不支持）',
  default: '未开启',
  granted: '已开启',
  denied: '已拒绝',
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
      {children}
    </label>
  )
}

export default function SettingsPanel({ settings, onChange, onAddExtra, onRemoveExtra, message, pointCount, perCheck, permission, onRequestPermission, onTestNotification }: SettingsPanelProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!name.trim() || !(value > 0)) return
    onAddExtra(name.trim(), value)
    setName('')
    setAmount('')
  }

  return (
    <section className="rounded-2xl bg-white shadow-md ring-1 ring-sky-100">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between rounded-2xl px-5 py-4 text-left hover:bg-sky-50/60 active:bg-sky-100"
      >
        <span className="text-lg font-semibold text-slate-800">设置</span>
        <span className="text-sm text-sky-600">{open ? '收起 ▲' : '展开 ▼'}</span>
      </button>
      {!open ? null : (
        <div className="space-y-5 border-t border-slate-100 px-5 py-5">
          {message ? <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-600">{message}</p> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="上班开始">
              <input type="time" className={inputClass} value={settings.workStart} onChange={(event) => onChange({ workStart: event.target.value })} />
            </Field>
            <Field label="上班结束">
              <input type="time" className={inputClass} value={settings.workEnd} onChange={(event) => onChange({ workEnd: event.target.value })} />
            </Field>
            <Field label="午休开始">
              <input type="time" className={inputClass} value={settings.lunchStart} onChange={(event) => onChange({ lunchStart: event.target.value })} />
            </Field>
            <Field label="午休结束">
              <input type="time" className={inputClass} value={settings.lunchEnd} onChange={(event) => onChange({ lunchEnd: event.target.value })} />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 accent-sky-500"
              checked={settings.includeLunch}
              onChange={(event) => onChange({ includeLunch: event.target.checked })}
            />
            午休也排打卡点
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="生成模式">
              <select className={inputClass} value={settings.mode} onChange={(event) => onChange({ mode: event.target.value as Settings['mode'] })}>
                <option value="interval">按间隔</option>
                <option value="count">按数量</option>
              </select>
            </Field>
            <Field label="间隔分钟（按间隔）">
              <input type="number" min="1" className={inputClass} disabled={settings.mode !== 'interval'} value={settings.intervalMinutes} onChange={(event) => onChange({ intervalMinutes: Number(event.target.value) })} />
            </Field>
            <Field label="重复提醒间隔（分钟）">
              <input type="number" min="1" className={inputClass} value={settings.reminderIntervalMinutes} onChange={(event) => onChange({ reminderIntervalMinutes: Number(event.target.value) })} />
            </Field>
            <Field label="系统通知权限">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onRequestPermission()}
                  disabled={permission === 'granted' || permission === 'unsupported'}
                  className="rounded-lg bg-sky-500 px-3 py-2 text-sm font-medium text-white hover:bg-sky-600 active:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  开启系统通知
                </button>
                <span className="text-xs text-slate-500">当前：{permissionText[permission]}</span>
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm font-medium text-sky-600 hover:bg-sky-50 active:bg-sky-100"
                >
                  测试通知
                </button>
              </div>
              {permission === 'denied' || permission === 'unsupported' ? (
                <p className="mt-1 text-xs text-slate-400">
                  {permission === 'denied' ? '浏览器已拒绝通知，将使用页面内提醒。' : '浏览器不支持通知，将使用页面内提醒。'}
                </p>
              ) : null}
            </Field>
            <Field label="上午打卡数（按数量）">
              <input type="number" min="0" className={inputClass} disabled={settings.mode !== 'count'} value={settings.morningCount} onChange={(event) => onChange({ morningCount: Number(event.target.value) })} />
            </Field>
            <Field label="下午打卡数（按数量）">
              <input type="number" min="0" className={inputClass} disabled={settings.mode !== 'count'} value={settings.afternoonCount} onChange={(event) => onChange({ afternoonCount: Number(event.target.value) })} />
            </Field>
            <Field label="每日携带总量 (ml)">
              <input type="number" min="1" className={inputClass} value={settings.totalAmount} onChange={(event) => onChange({ totalAmount: Number(event.target.value) })} />
            </Field>
          </div>
          <p className={`rounded-lg px-3 py-2 text-xs ${pointCount > 0 ? 'bg-sky-50 text-slate-500' : 'bg-amber-50 text-amber-700'}`}>
            {pointCount > 0 ? `当前 ${pointCount} 个点，每次约 ${formatPerCheck(perCheck)}` : '当前没有打卡点，无法计算每次水量，请调整上班时间或生成模式。'}
          </p>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">额外饮品</h3>
            {settings.extras.length === 0 ? (
              <p className="mb-3 text-sm text-slate-400">暂无额外饮品，可在下方添加（例如：牛奶 250）。</p>
            ) : (
              <ul className="mb-3 space-y-2">
                {settings.extras.map((extra) => (
                  <li key={extra.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="text-slate-700">{extra.name} · {extra.amount} ml</span>
                    <button type="button" onClick={() => onRemoveExtra(extra.id)} className="rounded-md px-2 py-1 text-xs text-rose-500 hover:bg-rose-50 active:bg-rose-100">
                      删除
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
              <div className="min-w-[120px] flex-1">
                <Field label="名称">
                  <input className={inputClass} placeholder="牛奶" value={name} onChange={(event) => setName(event.target.value)} />
                </Field>
              </div>
              <div className="w-24">
                <Field label="毫升">
                  <input type="number" min="1" className={inputClass} placeholder="250" value={amount} onChange={(event) => setAmount(event.target.value)} />
                </Field>
              </div>
              <button type="submit" className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 active:bg-sky-700">
                添加
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
