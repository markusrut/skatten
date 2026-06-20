import { Fragment, useEffect, useMemo } from 'react'
import type { TaxInputs } from './lib/types'
import { computeTax, buildSankey, defaultInputs, TAX_2026 } from './lib/tax'
import { PeriodContext, periodValue, type Period } from './lib/period'
import { usePersistedState, rawString } from './lib/usePersistedState'
import { ACCENT } from './lib/colors'
import { Segmented } from './components/controls'
import { SankeyChart } from './components/SankeyChart'
import { Cards } from './components/Cards'
import { Breakdown } from './components/Breakdown'
import { SummaryRail } from './components/SummaryRail'
import { GroupLabel, ThemeToggle, Legend, type Theme } from './components/chrome'
import type { SectionProps } from './components/sections/types'
import { RevenueSection } from './components/sections/RevenueSection'
import { CostsSection } from './components/sections/CostsSection'
import { CarSection } from './components/sections/CarSection'
import { PensionSection } from './components/sections/PensionSection'
import { SalarySection } from './components/sections/SalarySection'
import { TaxLocationSection } from './components/sections/TaxLocationSection'
import { DividendSection } from './components/sections/DividendSection'

const KEY = {
  inputs: 'skatten:v1',
  period: 'skatten:period',
  theme: 'skatten:theme',
  collapsed: 'skatten:collapsed',
}
// Control sections, grouped — single source of truth for both the id list and the render order.
const SECTION_GROUPS = [
  { group: 'Intäkter', items: [{ id: 'fakturering', Component: RevenueSection }] },
  {
    group: 'Bolagets kostnader',
    items: [
      { id: 'costs', Component: CostsSection },
      { id: 'car', Component: CarSection },
      { id: 'pension', Component: PensionSection },
    ],
  },
  {
    group: 'Uttag till dig',
    items: [
      { id: 'lon', Component: SalarySection },
      { id: 'skatteort', Component: TaxLocationSection },
      { id: 'utdelning', Component: DividendSection },
    ],
  },
] as const
const SECTION_IDS = SECTION_GROUPS.flatMap((g) => g.items.map((i) => i.id))

export default function App() {
  const [inp, setInp] = usePersistedState<TaxInputs>(KEY.inputs, defaultInputs, {
    parse: (raw) => ({ ...defaultInputs, ...JSON.parse(raw) }),
  })
  const [period, setPeriod] = usePersistedState<Period>(KEY.period, 'year', rawString<Period>())
  const [theme, setTheme] = usePersistedState<Theme>(KEY.theme, 'dark', rawString<Theme>())
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const [collapsed, setCollapsed] = usePersistedState<Record<string, boolean>>(KEY.collapsed, () => ({
    car: !inp.car.enabled,
    pension: !inp.pension.enabled,
  }))

  const result = useMemo(() => computeTax(inp), [inp])
  const graph = useMemo(() => buildSankey(result), [result])

  const patch = (p: Partial<TaxInputs>) => setInp((prev) => ({ ...prev, ...p }))
  const allCollapsed = SECTION_IDS.every((id) => collapsed[id])
  const setAllCollapsed = (v: boolean) =>
    setCollapsed(Object.fromEntries(SECTION_IDS.map((id) => [id, v])))

  const sectionProps = (id: string): SectionProps => ({
    inputs: inp,
    result,
    patch,
    collapsed: !!collapsed[id],
    setCollapsed: (v) => setCollapsed((c) => ({ ...c, [id]: v })),
  })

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
            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            />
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

            {SECTION_GROUPS.map((g) => (
              <Fragment key={g.group}>
                <GroupLabel>{g.group}</GroupLabel>
                {g.items.map(({ id, Component }) => (
                  <Component key={id} {...sectionProps(id)} />
                ))}
              </Fragment>
            ))}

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
                  <Legend color={ACCENT.income} label="intäkt" />
                  <Legend color={ACCENT.cost} label="kostnad" />
                  <Legend color={ACCENT.tax} label="skatt" />
                  <Legend color={ACCENT.owner} label="till dig" />
                  <Legend color={ACCENT.retain} label="kvar i bolag" />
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
