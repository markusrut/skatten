import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { CostItem, TaxInputs, TaxResult } from './lib/types'
import { computeTax, buildSankey, defaultInputs, KOMMUNER, TAX_2026 } from './lib/tax'
import { kr, krCompact, pct } from './lib/format'
import { Section, Slider, NumberField, Toggle, Segmented } from './components/controls'
import { SankeyChart } from './components/SankeyChart'
import { Cards } from './components/Cards'
import { Breakdown } from './components/Breakdown'
import { InfoTip } from './components/InfoTip'
import { PeriodContext, periodValue, useMoney, type Period } from './lib/period'

const STORAGE_KEY = 'skatten:v1'
const PERIOD_KEY = 'skatten:period'
const THEME_KEY = 'skatten:theme'
const COLLAPSE_KEY = 'skatten:collapsed'

type Theme = 'dark' | 'light'

function loadInputs(): TaxInputs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...defaultInputs, ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return defaultInputs
}

let costSeq = 1000

export default function App() {
  const [inp, setInp] = useState<TaxInputs>(loadInputs)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inp))
    } catch {
      /* ignore */
    }
  }, [inp])

  const [period, setPeriod] = useState<Period>(() => {
    try {
      return (localStorage.getItem(PERIOD_KEY) as Period) || 'year'
    } catch {
      return 'year'
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(PERIOD_KEY, period)
    } catch {
      /* ignore */
    }
  }, [period])

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem(THEME_KEY) as Theme) || 'dark'
    } catch {
      return 'dark'
    }
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  // Collapse state per control section (off-by-default features start collapsed)
  const SECTION_IDS = ['fakturering', 'costs', 'car', 'pension', 'lon', 'skatteort', 'utdelning']
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(COLLAPSE_KEY)
      if (raw) return JSON.parse(raw)
    } catch {
      /* ignore */
    }
    return { car: !inp.car.enabled, pension: !inp.pension.enabled }
  })
  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify(collapsed))
    } catch {
      /* ignore */
    }
  }, [collapsed])
  const toggleCollapse = (id: string) => setCollapsed((c) => ({ ...c, [id]: !c[id] }))
  const allCollapsed = SECTION_IDS.every((id) => collapsed[id])
  const setAllCollapsed = (v: boolean) =>
    setCollapsed(Object.fromEntries(SECTION_IDS.map((id) => [id, v])))

  const result = useMemo(() => computeTax(inp), [inp])
  const graph = useMemo(() => buildSankey(result), [result])

  // typed setter helper
  const set = <K extends keyof TaxInputs>(key: K, value: TaxInputs[K]) =>
    setInp((p) => ({ ...p, [key]: value }))

  const annualRevenue = result.revenue
  const { scale, unit } = periodValue(period)
  const m = (v: number) => kr(v * scale)
  const mc = (v: number) => krCompact(v * scale)
  const vacationHours = inp.vacation.enabled ? inp.vacation.weeks * 40 : 0
  const netBillableHoursYear = Math.max(0, inp.billableHoursPerMonth * 12 - vacationHours)

  return (
    <PeriodContext.Provider value={periodValue(period)}>
    <div className="mx-auto w-full max-w-[2200px] px-4 py-5 lg:px-6">
      {/* Header */}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight text-slate-50">
            <span className="text-income-400">●</span> Skatten
            <span className="rounded-md bg-ink-700/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              enmans-AB · {TAX_2026.year}
            </span>
          </h1>
          <p className="mt-0.5 text-[12.5px] text-slate-400">
            Pengaflöde från fakturering → skatt → dig själv. Dra i reglagen och se hur lön,
            utdelning och kostnader påverkar allt.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle theme={theme} onToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} />
          <div className="h-8 w-[150px]">
            <Segmented<Period>
              accent="income"
              className="h-full"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'year', label: 'År' },
                { value: 'month', label: 'Månad' },
              ]}
            />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* ── Controls ─────────────────────────────────────── */}
        <aside className="space-y-3.5 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1.5">
          <div className="flex items-center justify-end">
            <button
              onClick={() => setAllCollapsed(!allCollapsed)}
              className="text-[11px] font-medium text-slate-400 hover:text-slate-200"
            >
              {allCollapsed ? '▸ Visa alla' : '▾ Minimera alla'}
            </button>
          </div>
          <GroupLabel>Intäkter</GroupLabel>

          <Section
            title="Fakturering"
            accent="income"
            subtitle="Pengar in i bolaget · exkl. moms"
            collapsible
            collapsed={collapsed.fakturering}
            onToggleCollapse={() => toggleCollapse('fakturering')}
            summary={`${kr(inp.hourlyRate)}/h · ${netBillableHoursYear} h/år`}
            right={
              <span className="tnum text-[12px] font-semibold text-income-400">
                {mc(annualRevenue)}/{unit}
              </span>
            }
          >
            <Slider
              label="Timpris (exkl. moms)"
              accent="income"
              value={inp.hourlyRate}
              onChange={(v) => set('hourlyRate', v)}
              min={0}
              max={2500}
              step={25}
              unit="kr/h"
            />
            <Slider
              label="Debiterbara timmar"
              accent="income"
              value={inp.billableHoursPerMonth}
              onChange={(v) => set('billableHoursPerMonth', v)}
              min={0}
              max={200}
              step={1}
              unit="h/mån"
              help={`snitt · ${netBillableHoursYear} debiterbara h/år`}
            />
            <Toggle
              accent="income"
              checked={inp.vacation.enabled}
              onChange={(v) => set('vacation', { ...inp.vacation, enabled: v })}
              label="Semester (dras från årets timmar)"
            />
            <Slider
              label="Semesterveckor"
              accent="income"
              disabled={!inp.vacation.enabled}
              value={inp.vacation.weeks}
              onChange={(v) => set('vacation', { ...inp.vacation, weeks: v })}
              min={0}
              max={12}
              step={1}
              unit="v"
              help={
                inp.vacation.enabled
                  ? `−${vacationHours} h (${inp.vacation.weeks} v × 40 h) → ${netBillableHoursYear} h/år`
                  : '40 h dras per semestervecka'
              }
            />
            <NumberField
              label="Övriga intäkter"
              value={inp.otherMonthlyRevenue}
              onChange={(v) => set('otherMonthlyRevenue', v)}
              suffix="kr/mån"
            />
            <p className="rounded-lg bg-ink-900/50 px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-500">
              Alla belopp anges <span className="text-slate-300">exkl. moms</span>. Moms (25 %) är
              genomströmning — den läggs på fakturan, vidareförs till Skatteverket och påverkar inte
              vinst, lön eller utdelning.
            </p>
          </Section>

          <GroupLabel>Bolagets kostnader</GroupLabel>

          <CostsEditor
            costs={inp.costs}
            onChange={(costs) => set('costs', costs)}
            collapsed={collapsed.costs}
            onToggleCollapse={() => toggleCollapse('costs')}
          />

          <Section
            title="Tjänstebil"
            accent="cost"
            subtitle="Förmånsbil via bolaget"
            info={
              <InfoTip title="Bilförmån">
                <p>
                  En tjänstebil beskattas via ett schablonmässigt förmånsvärde: ca 0,29×prisbasbelopp
                  + en räntedel + 13 % av nybilspriset + fordonsskatt.
                </p>
                <p>
                  Förmånsvärdet läggs till din lön (du betalar inkomstskatt på det) och bolaget
                  betalar arbetsgivaravgift på det. Bolagets faktiska bilkostnader är avdragsgilla.
                </p>
                <p>
                  Miljöbilar (el, laddhybrid, gas) får nybilspriset nedsatt med ett fast belopp innan
                  beräkningen — vilket sänker förmånsvärdet.
                </p>
              </InfoTip>
            }
            collapsible
            collapsed={collapsed.car}
            onToggleCollapse={() => toggleCollapse('car')}
            summary={inp.car.enabled ? `${m(result.carBenefitValue)}/${unit} förmån` : 'Avstängd'}
            right={
              <Toggle
                accent="cost"
                checked={inp.car.enabled}
                onChange={(v) => {
                  set('car', { ...inp.car, enabled: v })
                  setCollapsed((c) => ({ ...c, car: !v }))
                }}
              />
            }
          >
            <Segmented<'exact' | 'estimate'>
              accent="cost"
              value={inp.car.valueMode}
              onChange={(v) => set('car', { ...inp.car, valueMode: v })}
              options={[
                { value: 'exact', label: 'Ange förmånsvärde' },
                { value: 'estimate', label: 'Från nybilspris' },
              ]}
            />

            {inp.car.valueMode === 'exact' ? (
              <>
                <NumberField
                  label="Bilförmånsvärde"
                  value={inp.car.formansvarde}
                  onChange={(v) => set('car', { ...inp.car, formansvarde: v })}
                  suffix="kr/år"
                  step={500}
                  disabled={!inp.car.enabled}
                />
                <a
                  href="https://www7.skatteverket.se/portal/bilformansberakning/"
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center gap-1.5 text-[11px] text-owner-400 hover:text-owner-300 ${
                    !inp.car.enabled ? 'pointer-events-none opacity-40' : ''
                  }`}
                >
                  <span aria-hidden>↗</span> Räkna ut exakt värde hos Skatteverket
                </a>
              </>
            ) : (
              <>
                <label className={`block ${!inp.car.enabled ? 'opacity-40' : ''}`}>
                  <span className="mb-1 block text-[12px] text-slate-300">Drivmedel</span>
                  <select
                    value={inp.car.driveType}
                    disabled={!inp.car.enabled}
                    onChange={(e) =>
                      set('car', {
                        ...inp.car,
                        driveType: e.target.value as TaxInputs['car']['driveType'],
                      })
                    }
                    className="w-full rounded-lg border border-ink-600 bg-ink-900/70 px-3 py-1.5 text-[13px] text-slate-100 outline-none focus:border-ink-500"
                  >
                    <option value="el">El / vätgas — nedsättning 350 000 kr</option>
                    <option value="laddhybrid">Laddhybrid — nedsättning 140 000 kr</option>
                    <option value="gas">Gas / biogas — nedsättning 100 000 kr</option>
                    <option value="bensin">Bensin / diesel — ingen nedsättning</option>
                  </select>
                </label>
                <Slider
                  label="Nybilspris"
                  accent="cost"
                  disabled={!inp.car.enabled}
                  value={inp.car.nybilspris}
                  onChange={(v) => set('car', { ...inp.car, nybilspris: v })}
                  min={150000}
                  max={1200000}
                  step={10000}
                  unit="kr"
                  format={krCompact}
                />
                <NumberField
                  label="Fordonsskatt"
                  value={inp.car.fordonsskatt}
                  onChange={(v) => set('car', { ...inp.car, fordonsskatt: v })}
                  suffix="kr/år"
                  step={50}
                  disabled={!inp.car.enabled}
                />
                <Toggle
                  accent="cost"
                  checked={inp.car.isSixYearsPlus}
                  onChange={(v) => set('car', { ...inp.car, isSixYearsPlus: v })}
                  label="Bil 6 år eller äldre (prisgolv 4×PBB)"
                />
              </>
            )}

            <Slider
              label="Bolagets bilkostnad"
              accent="cost"
              disabled={!inp.car.enabled}
              value={inp.car.monthlyCost}
              onChange={(v) => set('car', { ...inp.car, monthlyCost: v })}
              min={0}
              max={20000}
              step={500}
              unit="kr/mån"
              help="Leasing, drivmedel, försäkring (avdragsgillt)"
            />
            <NumberField
              label="Privat drivmedel (bolaget betalar)"
              value={inp.car.privateFuelMonthly}
              onChange={(v) => set('car', { ...inp.car, privateFuelMonthly: v })}
              suffix="kr/mån"
              step={100}
              disabled={!inp.car.enabled}
            />
            {inp.car.enabled && (
              <p className="tnum rounded-lg bg-ink-900/60 px-2.5 py-1.5 text-[11px] text-slate-400">
                Förmånsvärde: {m(result.carBenefitValue)}/{unit} — beskattas som lön, och bolaget
                betalar arbetsgivaravgift på det.
              </p>
            )}
          </Section>

          <Section
            title="Tjänstepension"
            accent="retain"
            subtitle="Avsättning via bolaget"
            info={
              <InfoTip title="Tjänstepension">
                <p>
                  Pensionsavsättning via bolaget är avdragsgill upp till 35 % av lönen (max
                  {' '}
                  {kr(TAX_2026.PENSION.CAP)}/år).
                </p>
                <p>
                  Istället för arbetsgivaravgift (31,42 %) betalar bolaget särskild löneskatt
                  24,26 %. Du betalar ingen inkomstskatt nu — pensionen beskattas först när den
                  betalas ut.
                </p>
              </InfoTip>
            }
            collapsible
            collapsed={collapsed.pension}
            onToggleCollapse={() => toggleCollapse('pension')}
            summary={inp.pension.enabled ? `${mc(inp.pension.monthlyPremium * 12)}/${unit}` : 'Avstängd'}
            right={
              <Toggle
                accent="retain"
                checked={inp.pension.enabled}
                onChange={(v) => {
                  set('pension', { ...inp.pension, enabled: v })
                  setCollapsed((c) => ({ ...c, pension: !v }))
                }}
              />
            }
          >
            <Slider
              label="Pensionspremie"
              accent="retain"
              disabled={!inp.pension.enabled}
              value={inp.pension.monthlyPremium}
              onChange={(v) => set('pension', { ...inp.pension, monthlyPremium: v })}
              min={0}
              max={30000}
              step={500}
              unit="kr/mån"
              help={`Särskild löneskatt 24,26 % i st. f. arbetsgivaravgift`}
            />
          </Section>

          <GroupLabel>Uttag till dig</GroupLabel>

          <Section
            title="Lön till dig"
            accent="owner"
            subtitle="Bruttolön per månad"
            collapsible
            collapsed={collapsed.lon}
            onToggleCollapse={() => toggleCollapse('lon')}
            summary={`${kr(inp.grossMonthlySalary)}/mån brutto`}
            right={
              <span className="tnum text-[12px] font-semibold text-owner-400">
                {mc(inp.grossMonthlySalary * 12)}/{unit}
              </span>
            }
          >
            <Slider
              label="Bruttolön"
              accent="owner"
              value={inp.grossMonthlySalary}
              onChange={(v) => set('grossMonthlySalary', v)}
              min={0}
              max={150000}
              step={1000}
              unit="kr/mån"
              help={`Netto ≈ ${kr(result.salaryTax.net / 12)}/mån · marginalskatt ${pct(
                result.salaryTax.marginalRate,
                0,
              )}`}
            />
            <BrytpunktMeter r={result} carOn={inp.car.enabled} />
          </Section>

          <Section
            title="Skatteort"
            accent="tax"
            subtitle="Var du är skattskriven"
            info={
              <InfoTip title="Kommunal- & statlig skatt">
                <p>
                  Kommunalskatten (inkl. region) varierar mellan kommuner, ca 29–36 %, och dras på
                  din lön.
                </p>
                <p>
                  Statlig skatt på 20 % tillkommer på beskattningsbar inkomst över brytpunkten
                  ({kr(TAX_2026.STATLIG.BRYTPUNKT)} i lön för 2026). Jobbskatteavdraget sänker den
                  kommunala skatten.
                </p>
              </InfoTip>
            }
            collapsible
            collapsed={collapsed.skatteort}
            onToggleCollapse={() => toggleCollapse('skatteort')}
            summary={`${inp.kommunName} · ${pct(inp.municipalRate, 2)}`}
          >
            <label className="block">
              <span className="mb-1 block text-[12px] text-slate-300">Kommun</span>
              <select
                value={inp.kommunName}
                onChange={(e) => {
                  const k = KOMMUNER.find((x) => x.name === e.target.value)
                  if (k) setInp((p) => ({ ...p, kommunName: k.name, municipalRate: k.rate }))
                }}
                className="w-full rounded-lg border border-ink-600 bg-ink-900/70 px-3 py-1.5 text-[13px] text-slate-100 outline-none focus:border-ink-500"
              >
                {KOMMUNER.map((k) => (
                  <option key={k.name} value={k.name}>
                    {k.name} — {pct(k.rate, 2)}
                  </option>
                ))}
              </select>
            </label>
            <Slider
              label="Kommunalskatt (justera fritt)"
              accent="tax"
              value={Math.round(inp.municipalRate * 10000) / 100}
              onChange={(v) => set('municipalRate', v / 100)}
              min={28}
              max={36}
              step={0.01}
              unit="%"
              format={(v) => v.toLocaleString('sv-SE', { minimumFractionDigits: 2 })}
            />
            <Toggle
              accent="tax"
              checked={inp.churchFee > 0}
              onChange={(v) => set('churchFee', v ? 0.0095 : 0)}
              label="Kyrkoavgift (≈0,95 %)"
            />
          </Section>

          <Section
            title="Utdelning (3:12)"
            accent="owner"
            subtitle="Lågbeskattad utdelning"
            info={
              <InfoTip title="3:12-reglerna">
                <p>
                  3:12 styr hur utdelning från ditt fåmansföretag beskattas. Inom ditt{' '}
                  <span className="text-owner-400">gränsbelopp</span> beskattas utdelning med bara
                  20 %. Över gränsbeloppet beskattas den som lön (tjänst), och över ett takbelopp som
                  kapital (30 %).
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
            collapsed={collapsed.utdelning}
            onToggleCollapse={() => toggleCollapse('utdelning')}
            summary={inp.dividend.enabled ? `${m(result.dividend.net)}/${unit} netto` : 'Avstängd'}
            right={
              <Toggle
                accent="owner"
                checked={inp.dividend.enabled}
                onChange={(v) => {
                  set('dividend', { ...inp.dividend, enabled: v })
                  setCollapsed((c) => ({ ...c, utdelning: !v }))
                }}
              />
            }
          >
            <Segmented
              accent="owner"
              value={inp.dividend.method}
              onChange={(v) => set('dividend', { ...inp.dividend, method: v })}
              options={[
                { value: 'forenkling', label: 'Förenklingsregeln' },
                { value: 'huvudregel', label: 'Huvudregeln' },
              ]}
            />
            {inp.dividend.method === 'huvudregel' && (
              <NumberField
                label="Omkostnadsbelopp (aktier)"
                value={inp.dividend.omkostnadsbelopp}
                onChange={(v) => set('dividend', { ...inp.dividend, omkostnadsbelopp: v })}
                suffix="kr"
                step={5000}
                disabled={!inp.dividend.enabled}
              />
            )}
            <NumberField
              label="Sparat utdelningsutrymme"
              value={inp.dividend.savedAllowance}
              onChange={(v) => set('dividend', { ...inp.dividend, savedAllowance: v })}
              suffix="kr"
              step={5000}
              disabled={!inp.dividend.enabled}
            />
            <Segmented
              accent="owner"
              value={inp.dividend.payoutMode}
              onChange={(v) => set('dividend', { ...inp.dividend, payoutMode: v })}
              options={[
                { value: 'maxLowTax', label: 'Max lågbeskattat' },
                { value: 'custom', label: 'Eget belopp' },
              ]}
            />
            {inp.dividend.payoutMode === 'custom' && (
              <Slider
                label="Utdelning"
                accent="owner"
                disabled={!inp.dividend.enabled}
                value={inp.dividend.customAnnual}
                onChange={(v) => set('dividend', { ...inp.dividend, customAnnual: v })}
                min={0}
                max={1_500_000}
                step={10000}
                unit="kr/år"
                format={krCompact}
              />
            )}
            {inp.dividend.enabled && (
              <div className="tnum space-y-0.5 rounded-lg bg-ink-900/60 px-2.5 py-2 text-[11px] text-slate-400">
                <div className="flex justify-between">
                  <span>Grundbelopp (4×IBB)</span>
                  <span className="text-slate-300">{kr(result.gransbeloppGrund)}</span>
                </div>
                {inp.dividend.method === 'huvudregel' && (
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
                {result.savedAllowanceCarryForward > 0 && inp.dividend.savedAllowance > 0 && (
                  <div className="flex justify-between">
                    <span>Sparat utrymme</span>
                    <span className="text-slate-300">{kr(inp.dividend.savedAllowance)}</span>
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
                        Den största utdelning du kan ta ut och bara betala 20 % skatt på — alltså
                        hela ditt gränsbelopp, begränsat av bolagets vinst efter skatt.
                      </p>
                      <p>
                        Tar du ut mer beskattas det överskjutande som tjänst (din marginalskatt)
                        eller, över takbeloppet, som kapital (30 %).
                      </p>
                    </InfoTip>
                  </span>
                  <span className="text-slate-300">{kr(result.maxLowTaxedDividend)}</span>
                </div>
                {result.dividend.gross > result.profitAfterTax + 1 && (
                  <p className="pt-0.5 text-tax-400">
                    ⚠ Utdelningen överstiger årets vinst ({kr(result.profitAfterTax)}) — bolagets
                    egna kapital minskar.
                  </p>
                )}
              </div>
            )}
          </Section>

          <button
            onClick={() => {
              if (confirm('Återställ alla värden till standard?')) setInp(defaultInputs)
            }}
            className="w-full rounded-lg border border-ink-600 bg-ink-800 py-2 text-[12px] text-slate-300 hover:bg-ink-700"
          >
            Återställ alla värden
          </button>
          <p className="px-1 pb-2 text-[10px] leading-relaxed text-slate-600">
            Förenklad modell för {TAX_2026.year}. Uppskattningar — inte skatterådgivning.
          </p>
        </aside>

        {/* ── Visualisation ────────────────────────────────── */}
        <main className="space-y-4">
          <Cards r={result} />

          <div className="rounded-2xl border border-ink-700/70 bg-ink-850/50 p-3 lg:p-4">
            <div className="mb-1 flex items-center justify-between px-1">
              <h2 className="text-[13px] font-semibold text-slate-200">Pengaflöde</h2>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-slate-400">
                <Legend color="var(--color-income-500)" label="intäkt" />
                <Legend color="var(--color-cost-500)" label="kostnad" />
                <Legend color="var(--color-tax-500)" label="skatt" />
                <Legend color="var(--color-owner-500)" label="till dig" />
                <Legend color="var(--color-retain-500)" label="kvar i bolag" />
              </div>
            </div>
            <SankeyChart graph={graph} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-2xl border border-ink-700/70 bg-ink-850/50 px-4 py-3">
              <h2 className="mb-1 text-[13px] font-semibold text-slate-200">Specifikation</h2>
              <Breakdown r={result} />
            </div>
            <SummaryRail r={result} />
          </div>
        </main>
      </div>
    </div>
    </PeriodContext.Provider>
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

function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-1 pt-1.5">
      <span className="text-[10px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
        {children}
      </span>
      <span className="h-px flex-1 bg-ink-700/70" />
    </div>
  )
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Byt till ljust tema' : 'Byt till mörkt tema'}
      className="grid h-8 w-8 place-items-center rounded-lg border border-ink-600 bg-ink-800 text-[15px] text-slate-300 hover:bg-ink-700"
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

function SummaryRail({ r }: { r: ReturnType<typeof computeTax> }) {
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

// ── Costs editor ────────────────────────────────────────────
function CostsEditor({
  costs,
  onChange,
  collapsed,
  onToggleCollapse,
}: {
  costs: CostItem[]
  onChange: (c: CostItem[]) => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}) {
  const { mc, unit } = useMoney()
  const total = costs.filter((c) => c.enabled).reduce((s, c) => s + c.monthlyAmount, 0)
  const activeCount = costs.filter((c) => c.enabled).length
  return (
    <Section
      title="Övriga kostnader"
      accent="cost"
      subtitle="Avdragsgilla driftskostnader"
      collapsible
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      summary={`${activeCount} aktiva poster`}
      right={
        <span className="tnum text-[12px] font-semibold text-cost-400">
          {mc(total * 12)}/{unit}
        </span>
      }
    >
      <div className="space-y-2">
        {costs.map((c) => (
          <div key={c.id} className="flex items-center gap-2">
            <Toggle
              accent="cost"
              checked={c.enabled}
              onChange={(v) => onChange(costs.map((x) => (x.id === c.id ? { ...x, enabled: v } : x)))}
            />
            <input
              value={c.label}
              onChange={(e) =>
                onChange(costs.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)))
              }
              className="min-w-0 flex-1 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[12px] text-slate-200 outline-none focus:border-ink-500"
            />
            <input
              type="number"
              value={c.monthlyAmount}
              step={500}
              onChange={(e) =>
                onChange(
                  costs.map((x) =>
                    x.id === c.id ? { ...x, monthlyAmount: Number(e.target.value) } : x,
                  ),
                )
              }
              className="tnum w-20 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-right text-[12px] text-slate-200 outline-none focus:border-ink-500"
            />
            <button
              onClick={() => onChange(costs.filter((x) => x.id !== c.id))}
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
          onChange([
            ...costs,
            { id: `c${costSeq++}`, label: 'Ny kostnad', monthlyAmount: 1000, enabled: true },
          ])
        }
        className="w-full rounded-lg border border-dashed border-ink-600 py-1.5 text-[12px] text-slate-400 hover:border-ink-500 hover:text-slate-200"
      >
        + Lägg till kostnad
      </button>
    </Section>
  )
}
