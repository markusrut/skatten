import { useMoney } from '../lib/period'
import { pct } from '../lib/format'
import type { TaxResult } from '../lib/types'

export function SummaryRail({ r }: { r: TaxResult }) {
  const { m } = useMoney()
  const rows: { label: string; value: string; tone: string }[] = [
    { label: 'Intäkt', value: m(r.revenue), tone: 'text-income-400' },
    { label: 'Till Skatteverket', value: m(r.toSkatteverket), tone: 'text-tax-400' },
    { label: 'Kvar i bolaget', value: m(r.retainedInCompany), tone: 'text-retain-400' },
    { label: 'Du får netto', value: m(r.toOwnerNet), tone: 'text-owner-400' },
  ]
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-ink-700/70 bg-linear-to-b from-ink-800/80 to-ink-850/60 p-4">
        <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Nyckeltal
        </h3>
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between">
              <span className="text-[12px] text-slate-400">{row.label}</span>
              <span className={`tnum text-[15px] font-semibold ${row.tone}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-ink-700/70 bg-ink-850/60 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[12px] text-slate-400">Effektiv skattekil</span>
          <span className="tnum text-[20px] font-bold text-tax-400">{pct(r.totalTaxWedge, 1)}</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Andel av intäkten som går till skatter & avgifter.
        </p>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-[12px] text-slate-400">Din effektiva skatt</span>
          <span className="tnum text-[15px] font-semibold text-slate-200">
            {pct(r.ownerEffectiveTaxRate, 1)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          På dina uttag (lön + utdelning), brutto → netto.
        </p>
      </div>
    </div>
  )
}
