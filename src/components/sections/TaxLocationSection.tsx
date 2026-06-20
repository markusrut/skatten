import { Section, Slider, Toggle, Select } from '../controls'
import { InfoTip } from '../InfoTip'
import { kr, pct } from '../../lib/format'
import { KOMMUNER, TAX_2026 } from '../../lib/tax'
import type { SectionProps } from './types'

export function TaxLocationSection({ inputs, patch, collapsed, setCollapsed }: SectionProps) {
  return (
    <Section
      title="Skatteort"
      accent="tax"
      subtitle="Var du är skattskriven"
      info={
        <InfoTip title="Kommunal- & statlig skatt">
          <p>
            Kommunalskatten (inkl. region) varierar mellan kommuner, ca 29–36 %, och dras på din
            lön.
          </p>
          <p>
            Statlig skatt på 20 % tillkommer på beskattningsbar inkomst över brytpunkten (
            {kr(TAX_2026.STATLIG.BRYTPUNKT)} i lön för 2026). Jobbskatteavdraget sänker den kommunala
            skatten.
          </p>
        </InfoTip>
      }
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={`${inputs.kommunName} · ${pct(inputs.municipalRate, 2)}`}
    >
      <Select
        label="Kommun"
        value={inputs.kommunName}
        onChange={(name) => {
          const k = KOMMUNER.find((x) => x.name === name)
          if (k) patch({ kommunName: k.name, municipalRate: k.rate })
        }}
        options={KOMMUNER.map((k) => ({ value: k.name, label: `${k.name} — ${pct(k.rate, 2)}` }))}
      />
      <Slider
        label="Kommunalskatt (justera fritt)"
        accent="tax"
        value={Math.round(inputs.municipalRate * 10000) / 100}
        onChange={(v) => patch({ municipalRate: v / 100 })}
        min={28}
        max={36}
        step={0.01}
        unit="%"
        format={(v) => v.toLocaleString('sv-SE', { minimumFractionDigits: 2 })}
      />
      <Toggle
        accent="tax"
        checked={inputs.churchFee > 0}
        onChange={(v) => patch({ churchFee: v ? 0.0095 : 0 })}
        label="Kyrkoavgift (≈0,95 %)"
      />
    </Section>
  )
}
