import { Section, Slider, NumberField, Toggle, Segmented } from '../controls'
import { InfoTip } from '../InfoTip'
import { useMoney } from '../../lib/period'
import { kr, krCompact } from '../../lib/format'
import { TAX_2026 } from '../../lib/tax'
import type { TaxInputs } from '../../lib/types'
import type { SectionProps } from './types'

export function DividendSection({ inputs, result, patch, collapsed, setCollapsed }: SectionProps) {
  const { m, unit } = useMoney()
  const dividend = inputs.dividend
  const setDividend = (p: Partial<TaxInputs['dividend']>) => patch({ dividend: { ...dividend, ...p } })

  return (
    <Section
      title="Utdelning (3:12)"
      accent="owner"
      subtitle="Lågbeskattad utdelning"
      info={
        <InfoTip title="3:12-reglerna">
          <p>
            3:12 styr hur utdelning från ditt fåmansföretag beskattas. Inom ditt{' '}
            <span className="text-owner-400">gränsbelopp</span> beskattas utdelning med bara 20 %.
            Över gränsbeloppet beskattas den som lön (tjänst), och över ett takbelopp som kapital
            (30 %).
          </p>
          <p>
            Gränsbelopp 2026 = grundbelopp 4×IBB ({kr(TAX_2026.TRETOLV.GRUNDBELOPP)}) + ev.
            lönebaserat utrymme (50 % av lönerna över 8×IBB) + räntebaserat utrymme.
          </p>
          <p>
            <span className="text-slate-300">Förenklingsregeln</span> = bara grundbeloppet.{' '}
            <span className="text-slate-300">Huvudregeln</span> = grundbelopp + lönebaserat +
            räntebaserat. Reformen 2026 slopade löneuttagskravet.
          </p>
        </InfoTip>
      }
      collapsible
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
      summary={dividend.enabled ? `${m(result.dividend.net)}/${unit} netto` : 'Avstängd'}
      right={
        <Toggle
          accent="owner"
          checked={dividend.enabled}
          onChange={(v) => {
            setDividend({ enabled: v })
            setCollapsed(!v)
          }}
        />
      }
    >
      <Segmented
        accent="owner"
        value={dividend.method}
        onChange={(v) => setDividend({ method: v })}
        options={[
          { value: 'forenkling', label: 'Förenklingsregeln' },
          { value: 'huvudregel', label: 'Huvudregeln' },
        ]}
      />
      {dividend.method === 'huvudregel' && (
        <NumberField
          label="Omkostnadsbelopp (aktier)"
          value={dividend.omkostnadsbelopp}
          onChange={(v) => setDividend({ omkostnadsbelopp: v })}
          suffix="kr"
          step={5000}
          disabled={!dividend.enabled}
        />
      )}
      <NumberField
        label="Sparat utdelningsutrymme"
        value={dividend.savedAllowance}
        onChange={(v) => setDividend({ savedAllowance: v })}
        suffix="kr"
        step={5000}
        disabled={!dividend.enabled}
      />
      <Segmented
        accent="owner"
        value={dividend.payoutMode}
        onChange={(v) => setDividend({ payoutMode: v })}
        options={[
          { value: 'maxLowTax', label: 'Max lågbeskattat' },
          { value: 'custom', label: 'Eget belopp' },
        ]}
      />
      {dividend.payoutMode === 'custom' && (
        <Slider
          label="Utdelning"
          accent="owner"
          disabled={!dividend.enabled}
          value={dividend.customAnnual}
          onChange={(v) => setDividend({ customAnnual: v })}
          min={0}
          max={1_500_000}
          step={10000}
          unit="kr/år"
          format={krCompact}
        />
      )}
      {dividend.enabled && (
        <div className="tnum space-y-0.5 rounded-lg bg-ink-900/60 px-2.5 py-2 text-[11px] text-slate-400">
          <div className="flex justify-between">
            <span>Grundbelopp (4×IBB)</span>
            <span className="text-slate-300">{kr(result.gransbeloppGrund)}</span>
          </div>
          {dividend.method === 'huvudregel' && (
            <>
              <div className="flex justify-between">
                <span>Lönebaserat utrymme</span>
                <span className="text-slate-300">{kr(result.gransbeloppLone)}</span>
              </div>
              {result.gransbeloppRanta > 0 && (
                <div className="flex justify-between">
                  <span>Räntebaserat utrymme</span>
                  <span className="text-slate-300">{kr(result.gransbeloppRanta)}</span>
                </div>
              )}
            </>
          )}
          {result.savedAllowanceCarryForward > 0 && dividend.savedAllowance > 0 && (
            <div className="flex justify-between">
              <span>Sparat utrymme</span>
              <span className="text-slate-300">{kr(dividend.savedAllowance)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-ink-700 pt-1 font-semibold">
            <span className="text-slate-300">Gränsbelopp totalt (20 %)</span>
            <span className="text-owner-400">{kr(result.gransbeloppTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="flex items-center gap-1">
              Max lågbeskattat
              <InfoTip title="Max lågbeskattat">
                <p>
                  Den största utdelning du kan ta ut och bara betala 20 % skatt på — alltså hela ditt
                  gränsbelopp, begränsat av bolagets vinst efter skatt.
                </p>
                <p>
                  Tar du ut mer beskattas det överskjutande som tjänst (din marginalskatt) eller,
                  över takbeloppet, som kapital (30 %).
                </p>
              </InfoTip>
            </span>
            <span className="text-slate-300">{kr(result.maxLowTaxedDividend)}</span>
          </div>
          {result.dividend.gross > result.profitAfterTax + 1 && (
            <p className="pt-0.5 text-tax-400">
              ⚠ Utdelningen överstiger årets vinst ({kr(result.profitAfterTax)}) — bolagets egna
              kapital minskar.
            </p>
          )}
        </div>
      )}
    </Section>
  )
}
