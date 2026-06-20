import { Section, Slider, NumberField, Toggle, SummaryAmount } from '../controls'
import { useMoney } from '../../lib/period'
import { kr } from '../../lib/format'
import type { TaxInputs } from '../../lib/types'
import type { SectionProps } from './types'

export function RevenueSection({ inputs, result, patch, collapsed, setCollapsed }: SectionProps) {
  const { mc, unit } = useMoney()
  const setVacation = (p: Partial<TaxInputs['vacation']>) =>
    patch({ vacation: { ...inputs.vacation, ...p } })
  const vacationHours = inputs.vacation.enabled ? inputs.vacation.weeks * 40 : 0
  const netBillableHoursYear = Math.max(0, inputs.billableHoursPerMonth * 12 - vacationHours)

  return (
    <Section
      title="Fakturering"
      accent="income"
      subtitle="Pengar in i bolaget · exkl. moms"
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={`${kr(inputs.hourlyRate)}/h · ${netBillableHoursYear} h/år`}
      right={
        <SummaryAmount accent="income">
          {mc(result.revenue)}/{unit}
        </SummaryAmount>
      }
    >
      <Slider
        label="Timpris (exkl. moms)"
        accent="income"
        value={inputs.hourlyRate}
        onChange={(v) => patch({ hourlyRate: v })}
        min={0}
        max={2500}
        step={25}
        unit="kr/h"
      />
      <Slider
        label="Debiterbara timmar"
        accent="income"
        value={inputs.billableHoursPerMonth}
        onChange={(v) => patch({ billableHoursPerMonth: v })}
        min={0}
        max={200}
        step={1}
        unit="h/mån"
        help={`snitt · ${netBillableHoursYear} debiterbara h/år`}
      />
      <Toggle
        accent="income"
        checked={inputs.vacation.enabled}
        onChange={(v) => setVacation({ enabled: v })}
        label="Semester (dras från årets timmar)"
      />
      <Slider
        label="Semesterveckor"
        accent="income"
        disabled={!inputs.vacation.enabled}
        value={inputs.vacation.weeks}
        onChange={(v) => setVacation({ weeks: v })}
        min={0}
        max={12}
        step={1}
        unit="v"
        help={
          inputs.vacation.enabled
            ? `−${vacationHours} h (${inputs.vacation.weeks} v × 40 h) → ${netBillableHoursYear} h/år`
            : '40 h dras per semestervecka'
        }
      />
      <NumberField
        label="Övriga intäkter"
        value={inputs.otherMonthlyRevenue}
        onChange={(v) => patch({ otherMonthlyRevenue: v })}
        suffix="kr/mån"
      />
      <p className="rounded-lg bg-ink-900/50 px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-500">
        Alla belopp anges <span className="text-slate-300">exkl. moms</span>. Moms (25 %) är
        genomströmning — den läggs på fakturan, vidareförs till Skatteverket och påverkar inte vinst,
        lön eller utdelning.
      </p>
    </Section>
  )
}
