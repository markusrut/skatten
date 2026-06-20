import { Section, Slider, SummaryAmount } from '../controls'
import { useMoney } from '../../lib/period'
import { kr, pct } from '../../lib/format'
import { TAX_2026 } from '../../lib/tax'
import type { TaxResult } from '../../lib/types'
import type { SectionProps } from './types'

export function SalarySection({ inputs, result, patch, collapsed, setCollapsed }: SectionProps) {
  const { mc, unit } = useMoney()

  return (
    <Section
      title="Lön till dig"
      accent="owner"
      subtitle="Bruttolön per månad"
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={`${kr(inputs.grossMonthlySalary)}/mån brutto`}
      right={
        <SummaryAmount accent="owner">
          {mc(inputs.grossMonthlySalary * 12)}/{unit}
        </SummaryAmount>
      }
    >
      <Slider
        label="Bruttolön"
        accent="owner"
        value={inputs.grossMonthlySalary}
        onChange={(v) => patch({ grossMonthlySalary: v })}
        min={0}
        max={150000}
        step={1000}
        unit="kr/mån"
        help={`Netto ≈ ${kr(result.salaryTax.net / 12)}/mån · marginalskatt ${pct(
          result.salaryTax.marginalRate,
          0,
        )}`}
      />
      <BrytpunktMeter r={result} carOn={inputs.car.enabled} />
    </Section>
  )
}

function BrytpunktMeter({ r, carOn }: { r: TaxResult; carOn: boolean }) {
  const bp = TAX_2026.STATLIG.BRYTPUNKT
  const ai = r.salaryTax.taxableEmploymentIncome
  const margin = r.salaryTax.marginToStateTax
  const over = margin > 0
  const fill = Math.min(100, (ai / bp) * 100)
  return (
    <div className="rounded-lg bg-ink-900/60 px-2.5 py-2">
      <div className="mb-1 flex items-baseline justify-between text-[11px]">
        <span className="text-slate-400">
          Lön{carOn ? ' + bilförmån' : ''}: <span className="tnum text-slate-200">{kr(ai)}</span>/år
        </span>
        <span className="tnum text-slate-500">brytpunkt {kr(bp)}</span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{
            width: `${fill}%`,
            background: over ? 'var(--color-tax-500)' : 'var(--color-owner-500)',
          }}
        />
        <div className="absolute inset-y-0 right-0 w-px bg-slate-400/60" />
      </div>
      <p className={`mt-1 text-[11px] ${over ? 'text-tax-400' : 'text-income-400'}`}>
        {over
          ? `${kr(margin)} över gränsen — 20 % statlig skatt på det`
          : `${kr(-margin)} kvar innan statlig skatt`}
      </p>
    </div>
  )
}
