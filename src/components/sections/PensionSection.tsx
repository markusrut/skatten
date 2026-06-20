import { Section, Slider, Toggle } from '../controls'
import { InfoTip } from '../InfoTip'
import { useMoney } from '../../lib/period'
import { kr } from '../../lib/format'
import { TAX_2026 } from '../../lib/tax'
import type { TaxInputs } from '../../lib/types'
import type { SectionProps } from './types'

export function PensionSection({ inputs, patch, collapsed, setCollapsed }: SectionProps) {
  const { mc, unit } = useMoney()
  const pension = inputs.pension
  const setPension = (p: Partial<TaxInputs['pension']>) =>
    patch({ pension: { ...pension, ...p } })

  return (
    <Section
      title="Tjänstepension"
      accent="retain"
      subtitle="Avsättning via bolaget"
      info={
        <InfoTip title="Tjänstepension">
          <p>
            Pensionsavsättning via bolaget är avdragsgill upp till 35 % av lönen (max{' '}
            {kr(TAX_2026.PENSION.CAP)}/år).
          </p>
          <p>
            Istället för arbetsgivaravgift (31,42 %) betalar bolaget särskild löneskatt 24,26 %. Du
            betalar ingen inkomstskatt nu — pensionen beskattas först när den betalas ut.
          </p>
        </InfoTip>
      }
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={pension.enabled ? `${mc(pension.monthlyPremium * 12)}/${unit}` : 'Avstängd'}
      right={
        <Toggle
          accent="retain"
          checked={pension.enabled}
          onChange={(v) => {
            setPension({ enabled: v })
            setCollapsed(!v)
          }}
        />
      }
    >
      <Slider
        label="Pensionspremie"
        accent="retain"
        disabled={!pension.enabled}
        value={pension.monthlyPremium}
        onChange={(v) => setPension({ monthlyPremium: v })}
        min={0}
        max={30000}
        step={500}
        unit="kr/mån"
        help={`Särskild löneskatt 24,26 % i st. f. arbetsgivaravgift`}
      />
    </Section>
  )
}
