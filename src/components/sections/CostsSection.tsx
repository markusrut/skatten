import { Section, Toggle, SummaryAmount } from '../controls'
import { useMoney } from '../../lib/period'
import type { CostItem } from '../../lib/types'
import type { SectionProps } from './types'

export function CostsSection({ inputs, patch, collapsed, setCollapsed }: SectionProps) {
  const { mc, unit } = useMoney()
  const costs = inputs.costs
  const setCosts = (c: CostItem[]) => patch({ costs: c })
  const total = costs.filter((c) => c.enabled).reduce((s, c) => s + c.monthlyAmount, 0)
  const activeCount = costs.filter((c) => c.enabled).length

  return (
    <Section
      title="Övriga kostnader"
      accent="cost"
      subtitle="Avdragsgilla driftskostnader"
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={`${activeCount} aktiva poster`}
      right={
        <SummaryAmount accent="cost">
          {mc(total * 12)}/{unit}
        </SummaryAmount>
      }
    >
      <div className="space-y-2">
        {costs.map((c) => (
          <div key={c.id} className="flex items-center gap-2">
            <Toggle
              accent="cost"
              checked={c.enabled}
              onChange={(v) => setCosts(costs.map((x) => (x.id === c.id ? { ...x, enabled: v } : x)))}
            />
            <input
              value={c.label}
              onChange={(e) =>
                setCosts(costs.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)))
              }
              className="min-w-0 flex-1 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[12px] text-slate-200 outline-none focus:border-ink-500"
            />
            <input
              type="number"
              value={c.monthlyAmount}
              step={500}
              onChange={(e) =>
                setCosts(
                  costs.map((x) =>
                    x.id === c.id ? { ...x, monthlyAmount: Number(e.target.value) } : x,
                  ),
                )
              }
              className="tnum w-20 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-right text-[12px] text-slate-200 outline-none focus:border-ink-500"
            />
            <button
              onClick={() => setCosts(costs.filter((x) => x.id !== c.id))}
              className="text-slate-500 hover:text-tax-400"
              aria-label="Ta bort"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={() =>
          setCosts([
            ...costs,
            { id: crypto.randomUUID(), label: 'Ny kostnad', monthlyAmount: 1000, enabled: true },
          ])
        }
        className="w-full rounded-lg border border-dashed border-ink-600 py-1.5 text-[12px] text-slate-400 hover:border-ink-500 hover:text-slate-200"
      >
        + Lägg till kostnad
      </button>
    </Section>
  )
}
