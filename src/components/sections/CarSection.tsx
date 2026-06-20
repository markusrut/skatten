import { Section, Slider, NumberField, Toggle, Segmented, Select } from '../controls'
import { InfoTip } from '../InfoTip'
import { useMoney } from '../../lib/period'
import { krCompact } from '../../lib/format'
import type { TaxInputs } from '../../lib/types'
import type { SectionProps } from './types'

export function CarSection({ inputs, result, patch, collapsed, setCollapsed }: SectionProps) {
  const { m, unit } = useMoney()
  const car = inputs.car
  const setCar = (p: Partial<TaxInputs['car']>) => patch({ car: { ...car, ...p } })

  return (
    <Section
      title="Tjänstebil"
      accent="cost"
      subtitle="Förmånsbil via bolaget"
      info={
        <InfoTip title="Bilförmån">
          <p>
            En tjänstebil beskattas via ett schablonmässigt förmånsvärde: ca 0,29×prisbasbelopp + en
            räntedel + 13 % av nybilspriset + fordonsskatt.
          </p>
          <p>
            Förmånsvärdet läggs till din lön (du betalar inkomstskatt på det) och bolaget betalar
            arbetsgivaravgift på det. Bolagets faktiska bilkostnader är avdragsgilla.
          </p>
          <p>
            Miljöbilar (el, laddhybrid, gas) får nybilspriset nedsatt med ett fast belopp innan
            beräkningen — vilket sänker förmånsvärdet.
          </p>
        </InfoTip>
      }
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={car.enabled ? `${m(result.carBenefitValue)}/${unit} förmån` : 'Avstängd'}
      right={
        <Toggle
          accent="cost"
          checked={car.enabled}
          onChange={(v) => {
            setCar({ enabled: v })
            setCollapsed(!v)
          }}
        />
      }
    >
      <Segmented<'exact' | 'estimate'>
        accent="cost"
        value={car.valueMode}
        onChange={(v) => setCar({ valueMode: v })}
        options={[
          { value: 'exact', label: 'Ange förmånsvärde' },
          { value: 'estimate', label: 'Från nybilspris' },
        ]}
      />

      {car.valueMode === 'exact' ? (
        <>
          <NumberField
            label="Bilförmånsvärde"
            value={car.formansvarde}
            onChange={(v) => setCar({ formansvarde: v })}
            suffix="kr/år"
            step={500}
            disabled={!car.enabled}
          />
          <a
            href="https://www7.skatteverket.se/portal/bilformansberakning/"
            target="_blank"
            rel="noreferrer"
            className={`flex items-center gap-1.5 text-[11px] text-owner-400 hover:text-owner-300 ${
              !car.enabled ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            <span aria-hidden>↗</span> Räkna ut exakt värde hos Skatteverket
          </a>
        </>
      ) : (
        <>
          <Select
            label="Drivmedel"
            value={car.driveType}
            onChange={(v) => setCar({ driveType: v })}
            disabled={!car.enabled}
            options={[
              { value: 'el', label: 'El / vätgas — nedsättning 350 000 kr' },
              { value: 'laddhybrid', label: 'Laddhybrid — nedsättning 140 000 kr' },
              { value: 'gas', label: 'Gas / biogas — nedsättning 100 000 kr' },
              { value: 'bensin', label: 'Bensin / diesel — ingen nedsättning' },
            ]}
          />
          <Slider
            label="Nybilspris"
            accent="cost"
            disabled={!car.enabled}
            value={car.nybilspris}
            onChange={(v) => setCar({ nybilspris: v })}
            min={150000}
            max={1200000}
            step={10000}
            unit="kr"
            format={krCompact}
          />
          <NumberField
            label="Fordonsskatt"
            value={car.fordonsskatt}
            onChange={(v) => setCar({ fordonsskatt: v })}
            suffix="kr/år"
            step={50}
            disabled={!car.enabled}
          />
          <Toggle
            accent="cost"
            checked={car.isSixYearsPlus}
            onChange={(v) => setCar({ isSixYearsPlus: v })}
            label="Bil 6 år eller äldre (prisgolv 4×PBB)"
          />
        </>
      )}

      <Slider
        label="Bolagets bilkostnad"
        accent="cost"
        disabled={!car.enabled}
        value={car.monthlyCost}
        onChange={(v) => setCar({ monthlyCost: v })}
        min={0}
        max={20000}
        step={500}
        unit="kr/mån"
        help="Leasing, drivmedel, försäkring (avdragsgillt)"
      />
      <NumberField
        label="Privat drivmedel (bolaget betalar)"
        value={car.privateFuelMonthly}
        onChange={(v) => setCar({ privateFuelMonthly: v })}
        suffix="kr/mån"
        step={100}
        disabled={!car.enabled}
      />
      {car.enabled && (
        <p className="tnum rounded-lg bg-ink-900/60 px-2.5 py-1.5 text-[11px] text-slate-400">
          Förmånsvärde: {m(result.carBenefitValue)}/{unit} — beskattas som lön, och bolaget betalar
          arbetsgivaravgift på det.
        </p>
      )}
    </Section>
  )
}
