// Swedish-locale formatting helpers. All money in the app is SEK.

const sek0 = new Intl.NumberFormat('sv-SE', {
  style: 'currency',
  currency: 'SEK',
  maximumFractionDigits: 0,
})

const num0 = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 })
const num1 = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 })

/** "1 234 567 kr" */
export function kr(value: number): string {
  return sek0.format(Math.round(value))
}

/** Compact "1,2 mkr" / "234 tkr" — for tight spots like Sankey labels. */
export function krCompact(value: number): string {
  const v = Math.round(value)
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${num1.format(v / 1_000_000)} mkr`
  if (abs >= 10_000) return `${num0.format(Math.round(v / 1000))} tkr`
  return `${num0.format(v)} kr`
}

/** "31,4 %" from a fraction (0.314) */
export function pct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toLocaleString('sv-SE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} %`
}

/** Plain grouped integer, no currency. */
export function n(value: number): string {
  return num0.format(Math.round(value))
}
