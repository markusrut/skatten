import type { TaxResult } from '../lib/types'
import { pct } from '../lib/format'
import { useMoney } from '../lib/period'

type Accent = 'income' | 'tax' | 'owner' | 'retain'

const ring: Record<Accent, string> = {
  income: 'var(--color-income-500)',
  tax: 'var(--color-tax-500)',
  owner: 'var(--color-owner-500)',
  retain: 'var(--color-retain-500)',
}

function Kpi({
  label,
  value,
  sub,
  accent,
  share,
}: {
  label: string
  value: number
  sub?: string
  accent: Accent
  share?: number // 0..1 fill bar
}) {
  const { m } = useMoney()
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-700/70 bg-ink-850/70 px-4 py-3.5">
      <div
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ background: ring[accent] }}
      />
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: ring[accent] }} />
        <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
          {label}
        </span>
      </div>
      <div
        className={`tnum mt-1.5 text-[22px] leading-none font-semibold ${
          value < 0 ? 'text-tax-400' : 'text-slate-50'
        }`}
      >
        {m(value)}
      </div>
      <div className="mt-1 flex items-center justify-between">
        {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
        {share !== undefined && (
          <span className="tnum text-[11px] text-slate-500">{pct(share, 0)} av intäkt</span>
        )}
      </div>
      {share !== undefined && (
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-700">
          <div
            className="h-full rounded-full transition-[width] duration-500"
            style={{ width: `${Math.min(100, share * 100)}%`, background: ring[accent] }}
          />
        </div>
      )}
    </div>
  )
}

export function Cards({ r }: { r: TaxResult }) {
  const rev = r.revenue || 1
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="Intäkt" value={r.revenue} accent="income" sub={`omsättning, in i bolaget`} />
      <Kpi
        label="Till Skatteverket"
        value={r.toSkatteverket}
        accent="tax"
        share={r.toSkatteverket / rev}
        sub={`alla skatter & avgifter`}
      />
      <Kpi
        label="Kvar i bolaget"
        value={r.retainedInCompany}
        accent="retain"
        share={Math.max(0, r.retainedInCompany) / rev}
        sub={`efter utdelning`}
      />
      <Kpi
        label="Du får (netto)"
        value={r.toOwnerNet}
        accent="owner"
        share={r.toOwnerNet / rev}
        sub={`lön + utdelning, efter skatt`}
      />
    </div>
  )
}
