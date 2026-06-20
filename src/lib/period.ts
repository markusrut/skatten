import { createContext, useContext } from 'react'
import { kr, krCompact } from './format'

export type Period = 'year' | 'month'

export interface PeriodValue {
  period: Period
  scale: number // 1 for year, 1/12 for month
  unit: string // 'år' | 'mån'
}

export const PeriodContext = createContext<PeriodValue>({ period: 'year', scale: 1, unit: 'år' })

/** Money formatters that respect the current year/month view. */
export function useMoney() {
  const { period, scale, unit } = useContext(PeriodContext)
  return {
    period,
    unit,
    scale,
    /** full SEK, scaled to the active period */
    m: (v: number) => kr(v * scale),
    /** compact SEK, scaled to the active period */
    mc: (v: number) => krCompact(v * scale),
  }
}

export function periodValue(period: Period): PeriodValue {
  return period === 'month'
    ? { period, scale: 1 / 12, unit: 'mån' }
    : { period, scale: 1, unit: 'år' }
}
