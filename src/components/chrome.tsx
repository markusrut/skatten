import type { ReactNode } from 'react'

export type Theme = 'dark' | 'light'

/** Uppercase divider label that groups control sections. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-1 pt-1.5">
      <span className="text-[10px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
        {children}
      </span>
      <span className="h-px flex-1 bg-ink-700/70" />
    </div>
  )
}

/** Sun/moon button that flips the colour theme. */
export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Byt till ljust tema' : 'Byt till mörkt tema'}
      className="grid h-8 w-8 place-items-center rounded-lg border border-ink-600 bg-ink-800 text-[15px] text-slate-300 hover:bg-ink-700"
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  )
}

/** Small coloured dot + label used in the Sankey legend. */
export function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}
