import type { TaxResult } from '../lib/types'
import { pct } from '../lib/format'
import { useMoney } from '../lib/period'

type Tone = 'in' | 'out' | 'tax' | 'owner' | 'neutral' | 'total'

const toneColor: Record<Tone, string> = {
  in: 'text-income-400',
  out: 'text-cost-400',
  tax: 'text-tax-400',
  owner: 'text-owner-400',
  neutral: 'text-slate-300',
  total: 'text-slate-50',
}

function Row({
  label,
  value,
  tone = 'neutral',
  note,
  indent,
  strong,
  sign,
}: {
  label: string
  value: number
  tone?: Tone
  note?: string
  indent?: boolean
  strong?: boolean
  sign?: '+' | '−'
}) {
  const { m } = useMoney()
  return (
    <div
      className={`flex items-baseline justify-between gap-3 py-1 ${
        strong ? 'border-t border-ink-700/70 pt-2 mt-1' : ''
      }`}
    >
      <span
        className={`text-[12.5px] ${indent ? 'pl-3.5' : ''} ${
          strong ? 'font-semibold text-slate-100' : 'text-slate-300'
        }`}
      >
        {label}
        {note && <span className="ml-1.5 text-[11px] text-slate-500">{note}</span>}
      </span>
      <span className={`tnum text-[12.5px] ${strong ? 'font-semibold' : ''} ${toneColor[tone]}`}>
        {sign && <span className="mr-0.5 opacity-70">{sign}</span>}
        {m(value)}
      </span>
    </div>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="py-2">
      <div className="mb-1 text-[10.5px] font-semibold tracking-wider text-slate-500 uppercase">
        {title}
      </div>
      {children}
    </div>
  )
}

export function Breakdown({ r }: { r: TaxResult }) {
  const { m } = useMoney()
  const d = r.dividend
  return (
    <div className="divide-y divide-ink-800/80">
      <Group title="Intäkter">
        <Row label="Fakturering" value={r.revenueBilling} tone="in" sign="+" />
        {r.revenueOther > 0 && (
          <Row label="Övriga intäkter" value={r.revenueOther} tone="in" sign="+" />
        )}
        <Row label="Summa intäkter" value={r.revenue} tone="in" strong />
      </Group>

      <Group title="Företagets kostnader">
        {r.operatingCosts > 0 && (
          <Row label="Driftskostnader" value={r.operatingCosts} tone="out" sign="−" />
        )}
        {r.carOperatingCost > 0 && (
          <Row label="Tjänstebil (faktisk kostnad)" value={r.carOperatingCost} tone="out" sign="−" />
        )}
        <Row label="Bruttolön till ägare" value={r.grossSalary} tone="out" sign="−" />
        <Row
          label="Arbetsgivaravgifter"
          value={r.employerContributions}
          tone="out"
          sign="−"
          note={r.carBenefitValue > 0 ? 'inkl. på bilförmån' : undefined}
        />
        {r.pensionPremium > 0 && (
          <Row label="Tjänstepension" value={r.pensionPremium} tone="out" sign="−" />
        )}
        {r.specialPayrollTax > 0 && (
          <Row label="Särskild löneskatt (pension)" value={r.specialPayrollTax} tone="out" sign="−" />
        )}
        <Row label="Summa avdragsgilla kostnader" value={r.totalDeductibleCosts} tone="out" strong />
      </Group>

      <Group title="Bolagsskatt">
        <Row label="Vinst före skatt" value={r.profitBeforeTax} tone="neutral" />
        <Row label="Bolagsskatt (20,6 %)" value={r.corporateTax} tone="tax" sign="−" />
        <Row label="Vinst efter skatt" value={r.profitAfterTax} tone="neutral" strong />
      </Group>

      <Group title="Lön → ägare">
        <Row label="Bruttolön" value={r.grossSalary} tone="neutral" />
        <p className="tnum mb-1 pl-0.5 text-[11px] text-slate-500">
          Skatteunderlag {m(r.salaryTax.taxableAfterGrundavdrag)}
          {r.carBenefitValue > 0 && <> · inkl. bilförmån {m(r.carBenefitValue)}</>} · efter
          grundavdrag {m(r.salaryTax.grundavdrag)}
        </p>
        <Row label="Kommunalskatt" value={r.salaryTax.municipalTax} tone="tax" sign="−" />
        {r.salaryTax.stateTax > 0 && (
          <Row label="Statlig skatt (20 %)" value={r.salaryTax.stateTax} tone="tax" sign="−" />
        )}
        {r.salaryTax.jobbskatteavdrag > 0 && (
          <Row label="Jobbskatteavdrag" value={r.salaryTax.jobbskatteavdrag} tone="in" sign="+" />
        )}
        {r.salaryTax.forvCredit > 0 && (
          <Row label="Skattered. förvärvsink." value={r.salaryTax.forvCredit} tone="in" sign="+" />
        )}
        {r.salaryTax.publicServiceFee > 0 && (
          <Row label="Public service-avgift" value={r.salaryTax.publicServiceFee} tone="tax" sign="−" />
        )}
        {r.salaryTax.churchFee > 0 && (
          <Row label="Kyrkoavgift" value={r.salaryTax.churchFee} tone="tax" sign="−" />
        )}
        <Row label="Netto lön" value={r.salaryTax.net} tone="owner" strong />
      </Group>

      {d.gross > 0 && (
        <Group title="Utdelning → ägare (3:12)">
          <Row label="Utdelning brutto" value={d.gross} tone="neutral" />
          {d.within20 > 0 && (
            <Row label="Inom gränsbelopp (20 %)" value={d.within20} tone="neutral" indent />
          )}
          {d.asService > 0 && (
            <Row label="Över gränsbelopp (tjänst)" value={d.asService} tone="neutral" indent />
          )}
          {d.asCapital30 > 0 && (
            <Row label="Över takbelopp (30 %)" value={d.asCapital30} tone="neutral" indent />
          )}
          <Row label="Skatt på utdelning" value={d.tax} tone="tax" sign="−" />
          <Row label="Netto utdelning" value={d.net} tone="owner" strong />
        </Group>
      )}

      <Group title="Summering">
        <Row label="Du får totalt (netto)" value={r.toOwnerNet} tone="owner" strong />
        <Row label="Till Skatteverket" value={r.toSkatteverket} tone="tax" strong />
        <Row label="Kvar i bolaget" value={r.retainedInCompany} tone="total" strong />
        <Row
          label="Skattekil totalt"
          value={r.toSkatteverket}
          tone="tax"
          note={`${pct(r.totalTaxWedge, 0)} av intäkt`}
        />
      </Group>
    </div>
  )
}
