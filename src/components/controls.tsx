import { useId } from 'react'
import type { ReactNode } from 'react'
import { ACCENT, type FlowAccent } from '../lib/colors'

type Accent = FlowAccent

const accentText: Record<Accent, string> = {
  income: 'text-income-400',
  cost: 'text-cost-400',
  tax: 'text-tax-400',
  owner: 'text-owner-400',
  retain: 'text-retain-400',
}

// ── Section panel ─────────────────────────────────────────────
export function Section({
  title,
  accent = 'income',
  right,
  children,
  subtitle,
  info,
  collapsible,
  collapsed,
  onToggleCollapse,
  summary,
}: {
  title: string
  accent?: Accent
  right?: ReactNode
  subtitle?: string
  children: ReactNode
  info?: ReactNode
  collapsible?: boolean
  collapsed?: boolean
  onToggleCollapse?: () => void
  summary?: ReactNode
}) {
  const isCollapsed = !!(collapsible && collapsed)
  return (
    <section className="rounded-2xl border border-ink-700/70 bg-ink-850/60 backdrop-blur-sm">
      <header
        className={`flex items-center justify-between gap-3 px-4 pt-3.5 pb-2 ${
          isCollapsed ? 'pb-3.5' : ''
        }`}
      >
        <div
          role={collapsible ? 'button' : undefined}
          tabIndex={collapsible ? 0 : undefined}
          onClick={collapsible ? onToggleCollapse : undefined}
          onKeyDown={
            collapsible
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onToggleCollapse?.()
                  }
                }
              : undefined
          }
          className={`-m-1 flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left transition-colors ${
            collapsible ? 'cursor-pointer hover:bg-ink-800/60' : 'cursor-default'
          }`}
        >
          {collapsible && (
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden
              className={`shrink-0 text-slate-400 transition-transform duration-150 ${
                isCollapsed ? '' : 'rotate-90'
              }`}
            >
              <path
                d="M6 3.5 10.5 8 6 12.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <span className="h-3.5 w-1 rounded-full" style={{ background: ACCENT[accent] }} />
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-wide text-slate-100">
              {title}
              {info}
            </h3>
            {subtitle && !isCollapsed && <p className="text-[11px] text-slate-400">{subtitle}</p>}
            {isCollapsed && summary && (
              <p className="truncate text-[11px] text-slate-400">{summary}</p>
            )}
          </div>
        </div>
        {right}
      </header>
      {!isCollapsed && <div className="space-y-3.5 px-4 pb-4 pt-1">{children}</div>}
    </section>
  )
}

// ── Slider ────────────────────────────────────────────────────
export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
  accent = 'income',
  format,
  help,
  disabled,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  accent?: Accent
  format?: (v: number) => string
  help?: string
  disabled?: boolean
}) {
  const display = format ? format(value) : value.toLocaleString('sv-SE')
  return (
    <label className={`block ${disabled ? 'opacity-40' : ''}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[12px] text-slate-300">{label}</span>
        <span className="tnum text-[12.5px] font-medium text-slate-100">
          {display}
          {unit && <span className="ml-0.5 text-slate-400">{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--accent' as string]: ACCENT[accent] }}
      />
      {help && <p className="mt-1 text-[10.5px] leading-snug text-slate-500">{help}</p>}
    </label>
  )
}

// ── Select ────────────────────────────────────────────────────
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  disabled?: boolean
}) {
  return (
    <label className={`block ${disabled ? 'opacity-40' : ''}`}>
      <span className="mb-1 block text-[12px] text-slate-300">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-lg border border-ink-600 bg-ink-900/70 px-3 py-1.5 text-[13px] text-slate-100 outline-none focus:border-ink-500"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

// ── Summary amount chip (collapsed-section header value) ───────
export function SummaryAmount({ accent, children }: { accent: Accent; children: ReactNode }) {
  return <span className={`tnum text-[12px] font-semibold ${accentText[accent]}`}>{children}</span>
}

// ── Numeric field ─────────────────────────────────────────────
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  step = 1000,
  min = 0,
  disabled,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  suffix?: string
  step?: number
  min?: number
  disabled?: boolean
}) {
  return (
    <label className={`block ${disabled ? 'opacity-40' : ''}`}>
      <span className="mb-1 block text-[12px] text-slate-300">{label}</span>
      <div className="flex items-center rounded-lg border border-ink-600 bg-ink-900/70 focus-within:border-ink-500">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          step={step}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="tnum w-full bg-transparent px-3 py-1.5 text-right text-[13px] text-slate-100 outline-none"
        />
        {suffix && <span className="pr-3 text-[12px] text-slate-400">{suffix}</span>}
      </div>
    </label>
  )
}

// ── Toggle switch ─────────────────────────────────────────────
export function Toggle({
  checked,
  onChange,
  label,
  accent = 'income',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: string
  accent?: Accent
}) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative h-5 w-9 shrink-0 rounded-full transition-colors"
        style={{ background: checked ? ACCENT[accent] : 'var(--color-ink-600)' }}
      >
        <span
          className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform"
          style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }}
        />
      </button>
      {label && (
        <label htmlFor={id} className="cursor-pointer text-[12px] text-slate-300">
          {label}
        </label>
      )}
    </div>
  )
}

// ── Segmented control ─────────────────────────────────────────
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  accent = 'owner',
  className = '',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  accent?: Accent
  className?: string
}) {
  return (
    <div className={`flex rounded-lg border border-ink-600 bg-ink-900/60 p-0.5 ${className}`}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className="flex-1 rounded-md px-2 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors"
            style={{
              background: active ? ACCENT[accent] : 'transparent',
              color: active ? '#06080d' : '#94a3b8',
            }}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
