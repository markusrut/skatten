// ════════════════════════════════════════════════════════════════════════
// Swedish single-owner AB (fåmansföretag) tax engine — income year 2026.
//
// Constants VERIFIED against Skatteverket SKV 433 utg. 36 (2025-12-10),
// regeringen.se/SCB, Prop. 2025/26:1 → SFS 2025:1361 (reformed 3:12),
// prop. 2025/26:32 (förstärkt jobbskatteavdrag), prop. 2020/21:156 (bilförmån).
//
// Assumptions (v1): owner under 66, 100 % sole owner of one AB, only
// arbetsinkomst. This is an estimate — not tax advice.
// ════════════════════════════════════════════════════════════════════════

import type { TaxInputs, TaxResult, SankeyGraph } from './types'

export const TAX_2026 = {
  year: 2026,

  // Base amounts (fastställda for 2026)
  PBB: 59200, // prisbasbelopp
  IBB: 83400, // inkomstbasbelopp 2026 — used for 3:12 takbelopp
  IBB_PRIOR: 80600, // inkomstbasbelopp 2025 — used for 3:12 grundbelopp & löneavdrag
  SLR: 0.0255, // statslåneränta per 30 nov 2025
  SLR_FLOOR: 0.005,

  BOLAGSSKATT: 0.206, // corporate income tax (cut to 20 % was NOT enacted)

  ARBGIV_FULL: 0.3142, // arbetsgivaravgift, born 1959–2002
  SLP: 0.2426, // särskild löneskatt på pensionskostnader

  STATLIG: {
    RATE: 0.2,
    SKIKTGRANS: 643000, // 20 % on beskattningsbar förvärvsinkomst above this
    BRYTPUNKT: 660400, // ≈ gross salary where state tax kicks in
  },

  GRUNDAVDRAG: {
    K_LOW: 0.423,
    SLOPE_UP: 0.2,
    K_MAX: 0.77,
    SLOPE_DOWN: 0.1,
    K_MIN: 0.293,
    BP1: 0.99,
    BP2: 2.72,
    BP3: 3.11,
    BP4: 7.88,
  },

  JOBBSKATTEAVDRAG: {
    K1: 0.91,
    COEF_MID: 0.3874, // förstärkt JSA in force 1 jan 2026
    K2: 3.24,
    BASE_HIGH: 1.813,
    COEF_HIGH: 0.251,
    K3: 8.08,
    TOP_GRUNDBELOPP: 3.027,
  },
  BEGRAVNING_TROSSAMFUND_PP: 0.0116, // subtracted from kommun rate to get KI for JSA

  PUBLIC_SERVICE: { RATE: 0.01, MAX: 1184 },
  FORVARV_CREDIT: { THRESHOLD: 40000, RATE: 0.0075, MAX: 1500 },

  // 3:12 — reformed unified additive model, in force 2026-01-01
  TRETOLV: {
    GRUNDBELOPP: 4 * 80600, // 4 × IBB_prior = 322 400 (100 % sole owner)
    LONEAVDRAG: 8 * 80600, // 8 × IBB_prior = 644 800 (flat deduction from wage base)
    LONEBASERAT_PCT: 0.5,
    LONEBASE_SALARY_CAP_X: 50, // wage base ≤ 50× own cash salary
    RANT_ADDON: 0.09, // SLR + 9 pp
    RANT_OMKOSTNAD_FLOOR: 100000,
    KVOTERING: 2 / 3,
    KAPITAL_RATE: 0.3, // → within gränsbelopp effective 20 %
    TAKBELOPP_UTDELNING: 90 * 83400, // 90 × IBB = 7 506 000 (tjänst cap, rolling window)
  },

  BILFORMAN: {
    PRISBASBELOPPSDEL_K: 0.29, // × PBB
    RANTE_SLR_COEF: 0.7,
    RANTE_ADDON: 0.01, // rate = 0.70×SLR + 0.01 = 2.785 %
    PRISRELATERAD_K: 0.13, // 13 % of nybilspris
    NYBILSPRIS_FLOOR_PBB: 4, // 4×PBB, only for 6+ year cars
    DRIVMEDEL_EMPLOYEE_MULT: 1.2,
    // Miljöbil-nedsättning: fixed amount subtracted from nybilspris before the formula
    // (61 kap. 8 a § IL, Prop. 2021/22:173 — unchanged for 2026). Capped at 50 % of nybilspris.
    MILJOBIL: {
      el: 350000, // elbil & vätgasbil
      laddhybrid: 140000, // laddbar hybrid
      gas: 100000, // fordonsgas/biogas (ej gasol)
      bensin: 0, // bensin/diesel/icke-laddbar hybrid/etanol — ingen nedsättning
    },
  },

  PENSION: { HUVUDREGEL_PCT: 0.35, CAP: 10 * 59200 }, // 35 % of salary, capped 10×PBB
} as const

// Named example kommuner (total kommun+region rate, excl. begravning/trossamfund), SCB 2026.
export const KOMMUNER: { name: string; rate: number }[] = [
  { name: 'Österåker (lägst)', rate: 0.2893 },
  { name: 'Kävlinge', rate: 0.2959 },
  { name: 'Lidingö', rate: 0.2967 },
  { name: 'Danderyd', rate: 0.2998 },
  { name: 'Solna', rate: 0.3008 },
  { name: 'Stockholm', rate: 0.3023 },
  { name: 'Genomsnitt', rate: 0.3238 },
  { name: 'Göteborg', rate: 0.332 },
  { name: 'Malmö', rate: 0.3324 },
  { name: 'Sorsele', rate: 0.3545 },
  { name: 'Vilhelmina', rate: 0.355 },
  { name: 'Dorotea (högst)', rate: 0.3565 },
]

const yr = (m: number) => m * 12

// ── Grundavdrag (under 66), bracketed × PBB, rounded up to nearest 100 ──
function grundavdrag(ffi: number): number {
  const P = TAX_2026.PBB
  const G = TAX_2026.GRUNDAVDRAG
  let ga: number
  if (ffi <= G.BP1 * P) ga = G.K_LOW * P
  else if (ffi <= G.BP2 * P) ga = G.K_LOW * P + G.SLOPE_UP * (ffi - G.BP1 * P)
  else if (ffi <= G.BP3 * P) ga = G.K_MAX * P
  else if (ffi <= G.BP4 * P) ga = G.K_MAX * P - G.SLOPE_DOWN * (ffi - G.BP3 * P)
  else ga = G.K_MIN * P
  return Math.ceil(ga / 100) * 100
}

// ── Jobbskatteavdrag (under 66) — reduces municipal tax only ──
function jobbskatteavdrag(ai: number, ga: number, kiJsa: number): number {
  const P = TAX_2026.PBB
  const J = TAX_2026.JOBBSKATTEAVDRAG
  let g: number
  if (ai <= J.K1 * P) g = ai
  else if (ai <= J.K2 * P) g = J.K1 * P + J.COEF_MID * (ai - J.K1 * P)
  else if (ai <= J.K3 * P) g = J.BASE_HIGH * P + J.COEF_HIGH * (ai - J.K2 * P)
  else g = J.TOP_GRUNDBELOPP * P
  return Math.max(0, (g - ga) * kiJsa)
}

// ── Bilförmånsvärde (annual) ──
function bilformansvarde(car: TaxInputs['car']): number {
  if (!car.enabled) return 0
  if (car.valueMode === 'exact') return Math.max(0, car.formansvarde) // entered from Skatteverket
  const B = TAX_2026.BILFORMAN
  const slrUsed = Math.max(TAX_2026.SLR, TAX_2026.SLR_FLOOR)
  const basePrice = car.isSixYearsPlus
    ? Math.max(car.nybilspris, B.NYBILSPRIS_FLOOR_PBB * TAX_2026.PBB)
    : car.nybilspris
  // Miljöbil-nedsättning: subtract a fixed amount, capped at 50 % of nybilspris.
  const reduction = Math.min(B.MILJOBIL[car.driveType] ?? 0, 0.5 * basePrice)
  const nbp = basePrice - reduction
  const prisbasbeloppsdel = B.PRISBASBELOPPSDEL_K * TAX_2026.PBB // unaffected by reduction
  const ranterelaterat = nbp * (B.RANTE_SLR_COEF * slrUsed + B.RANTE_ADDON)
  const prisrelaterat = B.PRISRELATERAD_K * nbp
  return prisbasbeloppsdel + ranterelaterat + prisrelaterat + car.fordonsskatt
}

export function computeTax(inp: TaxInputs): TaxResult {
  const T = TAX_2026

  // 1 — Revenue. Vacation removes 40 h per week from the yearly billable total.
  const VACATION_HOURS_PER_WEEK = 40
  const vacationHours = inp.vacation.enabled ? inp.vacation.weeks * VACATION_HOURS_PER_WEEK : 0
  const yearlyBillableHours = Math.max(0, inp.billableHoursPerMonth * 12 - vacationHours)
  const revenueBilling = inp.hourlyRate * yearlyBillableHours
  const revenueOther = yr(inp.otherMonthlyRevenue)
  const revenue = revenueBilling + revenueOther

  // 2 — Owner compensation
  const grossSalary = yr(inp.grossMonthlySalary)
  const carBenefitValue = bilformansvarde(inp.car)
  const fuelMarket = inp.car.enabled ? yr(inp.car.privateFuelMonthly) : 0
  const fuelBenefitIncome = fuelMarket * T.BILFORMAN.DRIVMEDEL_EMPLOYEE_MULT
  const fuelAvgiftBase = fuelMarket // ×1.0 for arbetsgivaravgift

  const avgiftBase = grossSalary + carBenefitValue + fuelAvgiftBase
  const employerContributions = avgiftBase * T.ARBGIV_FULL

  const pensionPremium = inp.pension.enabled ? yr(inp.pension.monthlyPremium) : 0
  const specialPayrollTax = pensionPremium * T.SLP

  // 3 — Deductible costs & profit
  const operatingCosts = inp.costs
    .filter((c) => c.enabled)
    .reduce((s, c) => s + yr(c.monthlyAmount), 0)
  const carOperatingCost = inp.car.enabled ? yr(inp.car.monthlyCost) : 0

  const totalDeductibleCosts =
    operatingCosts +
    carOperatingCost +
    grossSalary +
    employerContributions +
    pensionPremium +
    specialPayrollTax

  const profitBeforeTax = revenue - totalDeductibleCosts

  // 4 — Bolagsskatt
  const corporateTax = Math.max(0, profitBeforeTax) * T.BOLAGSSKATT
  const profitAfterTax = profitBeforeTax - corporateTax

  // 5 — 3:12 gränsbelopp (reformed additive model)
  const gransbeloppGrund = T.TRETOLV.GRUNDBELOPP
  const wageBaseCapped = Math.min(grossSalary, T.TRETOLV.LONEBASE_SALARY_CAP_X * grossSalary)
  const gransbeloppLone =
    T.TRETOLV.LONEBASERAT_PCT * Math.max(0, wageBaseCapped - T.TRETOLV.LONEAVDRAG)
  const gransbeloppRanta =
    Math.max(0, inp.dividend.omkostnadsbelopp - T.TRETOLV.RANT_OMKOSTNAD_FLOOR) *
    (T.SLR + T.TRETOLV.RANT_ADDON)

  const gransbeloppThisYear =
    inp.dividend.method === 'forenkling'
      ? gransbeloppGrund
      : gransbeloppGrund + gransbeloppLone + gransbeloppRanta
  const gransbeloppTotal = gransbeloppThisYear + inp.dividend.savedAllowance

  // 6 — Dividend capacity & requested amount
  const maxDividendPossible = Math.max(0, profitAfterTax)
  const maxLowTaxedDividend = Math.min(gransbeloppTotal, maxDividendPossible)

  let dividendGross = 0
  if (inp.dividend.enabled) {
    // maxLowTax stays within available profit; custom may exceed it (drains reserves → negative retained)
    dividendGross =
      inp.dividend.payoutMode === 'maxLowTax'
        ? maxLowTaxedDividend
        : Math.max(0, inp.dividend.customAnnual)
  }

  // 8 — Income tax on salary (needed before dividend tjänst-part marginal)
  const arbetsinkomst = grossSalary + carBenefitValue + fuelBenefitIncome
  const ga = grundavdrag(arbetsinkomst)
  const bfi = Math.max(0, arbetsinkomst - ga)

  const municipalTax = bfi * inp.municipalRate
  const stateTax = Math.max(0, bfi - T.STATLIG.SKIKTGRANS) * T.STATLIG.RATE
  const kiJsa = inp.municipalRate - T.BEGRAVNING_TROSSAMFUND_PP
  const jsa = Math.min(jobbskatteavdrag(arbetsinkomst, ga, kiJsa), municipalTax)
  const forvCredit =
    bfi <= T.FORVARV_CREDIT.THRESHOLD
      ? 0
      : Math.min((bfi - T.FORVARV_CREDIT.THRESHOLD) * T.FORVARV_CREDIT.RATE, T.FORVARV_CREDIT.MAX)
  const publicServiceFee = Math.min(bfi * T.PUBLIC_SERVICE.RATE, T.PUBLIC_SERVICE.MAX)
  const churchFee = bfi * inp.churchFee

  const incomeTaxOnSalary =
    municipalTax + stateTax - jsa - forvCredit + publicServiceFee + churchFee
  const netSalary = grossSalary - incomeTaxOnSalary

  const aboveBrytpunkt = bfi > T.STATLIG.SKIKTGRANS
  const marginalRate = aboveBrytpunkt ? inp.municipalRate + T.STATLIG.RATE : inp.municipalRate

  // 7 — Dividend split (20 % / tjänst / 30 %)
  const within20 = Math.min(dividendGross, gransbeloppTotal)
  const aboveGrans = Math.max(0, dividendGross - gransbeloppTotal)
  const tjanstPart = Math.min(aboveGrans, T.TRETOLV.TAKBELOPP_UTDELNING)
  const highPart = aboveGrans - tjanstPart

  // 9 — Tax on dividend. tjänst-part stacks on top of salary income.
  const tax20 = within20 * T.TRETOLV.KVOTERING * T.TRETOLV.KAPITAL_RATE // = within20 × 0.20
  const roomToSkikt = Math.max(0, T.STATLIG.SKIKTGRANS - bfi)
  const tjanstLow = Math.min(tjanstPart, roomToSkikt)
  const tjanstHigh = tjanstPart - tjanstLow
  const taxTjanst = tjanstLow * inp.municipalRate + tjanstHigh * (inp.municipalRate + T.STATLIG.RATE)
  const tax30 = highPart * T.TRETOLV.KAPITAL_RATE
  const dividendTax = tax20 + taxTjanst + tax30
  const netDividend = dividendGross - dividendTax

  // 10 — Roll-ups
  const toSkatteverket =
    employerContributions + specialPayrollTax + corporateTax + incomeTaxOnSalary + dividendTax
  const toOwnerNet = netSalary + netDividend
  const retainedInCompany = profitAfterTax - dividendGross
  const realCostsOut = operatingCosts + carOperatingCost + pensionPremium

  const ownerGrossTotal = grossSalary + dividendGross
  const ownerTaxes = incomeTaxOnSalary + dividendTax
  const ownerEffectiveTaxRate = ownerGrossTotal > 0 ? ownerTaxes / ownerGrossTotal : 0
  const totalTaxWedge = revenue > 0 ? toSkatteverket / revenue : 0

  const savedAllowanceCarryForward = Math.max(0, gransbeloppTotal - dividendGross)

  return {
    revenue,
    revenueBilling,
    revenueOther,
    operatingCosts,
    carOperatingCost,
    carBenefitValue,
    pensionPremium,
    specialPayrollTax,
    grossSalary,
    employerContributions,
    totalDeductibleCosts,
    profitBeforeTax,
    corporateTax,
    profitAfterTax,
    gransbeloppGrund,
    gransbeloppLone,
    gransbeloppRanta,
    gransbeloppThisYear,
    gransbeloppTotal,
    maxDividendPossible,
    maxLowTaxedDividend,
    dividend: {
      gross: dividendGross,
      within20,
      asService: tjanstPart,
      asCapital30: highPart,
      tax: dividendTax,
      net: netDividend,
    },
    savedAllowanceCarryForward,
    salaryTax: {
      taxableEmploymentIncome: arbetsinkomst,
      grundavdrag: ga,
      taxableAfterGrundavdrag: bfi,
      municipalTax,
      stateTax,
      publicServiceFee,
      churchFee,
      jobbskatteavdrag: jsa,
      forvCredit,
      totalTax: incomeTaxOnSalary,
      net: netSalary,
      marginalRate,
      marginToStateTax: bfi - T.STATLIG.SKIKTGRANS,
    },
    toSkatteverket,
    toOwnerNet,
    retainedInCompany,
    realCostsOut,
    ownerGrossTotal,
    ownerEffectiveTaxRate,
    totalTaxWedge,
  }
}

// ── Sankey graph (balanced: Σ in = Σ out at every node, surplus OR deficit) ──
export function buildSankey(r: TaxResult): SankeyGraph {
  const st = r.salaryTax
  const d = r.dividend
  const deficit = Math.max(0, -r.retainedInCompany) // money pulled from reserves when payouts > income
  const nz = (xs: { label: string; value: number }[]) => xs.filter((x) => Math.abs(x.value) > 0.5)

  // sub-taxes on the dividend, for the dividend→skatt tooltip
  const divTaxWithin = d.within20 * TAX_2026.TRETOLV.KVOTERING * TAX_2026.TRETOLV.KAPITAL_RATE
  const divTax30 = d.asCapital30 * TAX_2026.TRETOLV.KAPITAL_RATE
  const divTaxTjanst = Math.max(0, d.tax - divTaxWithin - divTax30)

  // order = vertical rank within a column (lower = higher up). Costs & pension on top,
  // Skatteverket in the middle, owner payouts at the bottom.
  const nodes: SankeyGraph['nodes'] = [
    {
      id: 'intakt',
      label: 'Intäkt',
      group: 'income',
      order: 0,
      note: 'Fakturering och övriga intäkter, exkl. moms.',
      breakdown: nz([
        { label: 'Fakturering', value: r.revenueBilling },
        { label: 'Övriga intäkter', value: r.revenueOther },
      ]),
    },
    {
      id: 'bolaget',
      label: 'Bolaget',
      group: 'hub',
      order: 0,
      note: 'Alla pengar som passerar bolaget fördelas härifrån.',
    },
    {
      id: 'costs',
      label: 'Driftskostnader',
      group: 'cost',
      order: 0,
      note: 'Avdragsgilla kostnader som sänker vinsten.',
    },
    { id: 'pension', label: 'Pension', group: 'owner', order: 7, note: 'Avsatt till din tjänstepension.' },
    {
      id: 'skatt',
      label: 'Skatteverket',
      group: 'tax',
      order: 2,
      note: 'Alla skatter och avgifter.',
      breakdown: nz([
        { label: 'Arbetsgivaravgifter', value: r.employerContributions },
        { label: 'Särskild löneskatt (pension)', value: r.specialPayrollTax },
        { label: 'Bolagsskatt', value: r.corporateTax },
        { label: 'Inkomstskatt på lön', value: st.totalTax },
        { label: 'Skatt på utdelning', value: d.tax },
      ]),
    },
    { id: 'salary', label: 'Bruttolön', group: 'owner', order: 3 },
    { id: 'dividend', label: 'Utdelning', group: 'owner', order: 4 },
    {
      id: 'owner',
      label: 'Du (netto)',
      group: 'owner',
      order: 6,
      note: 'Det du får ut, efter skatt.',
      breakdown: nz([
        { label: 'Nettolön', value: st.net },
        { label: 'Netto utdelning', value: d.net },
      ]),
    },
  ]

  if (r.retainedInCompany >= 0) {
    nodes.push({
      id: 'retained',
      label: 'Kvar i bolaget',
      group: 'retain',
      order: 8,
      note: 'Vinst efter skatt som inte delas ut — fritt eget kapital.',
    })
  } else {
    nodes.push({
      id: 'deficit',
      label: 'Underskott (ur reserver)',
      group: 'cost',
      order: 1,
      note: 'Utbetalningarna är större än intäkten. Mellanskillnaden tas ur bolagets egna kapital — resultatet blir negativt.',
    })
  }

  const links: SankeyGraph['links'] = [
    {
      source: 'intakt',
      target: 'bolaget',
      value: r.revenue,
      group: 'income',
      flowTitle: 'Intäkt in i bolaget',
      note: 'Belopp exkl. moms — moms är genomströmning och räknas inte med.',
      breakdown: nz([
        { label: 'Fakturering', value: r.revenueBilling },
        { label: 'Övriga intäkter', value: r.revenueOther },
      ]),
    },
  ]

  if (deficit > 0) {
    links.push({
      source: 'deficit',
      target: 'bolaget',
      value: deficit,
      group: 'cost',
      flowTitle: 'Tas ur bolagets reserver',
      note: 'Utbetalningarna överstiger intäkten — bolagets egna kapital minskar.',
    })
  }

  links.push(
    {
      source: 'bolaget',
      target: 'costs',
      value: r.operatingCosts + r.carOperatingCost,
      group: 'cost',
      flowTitle: 'Driftskostnader',
      note: 'Avdragsgilla — sänker bolagets skattepliktiga vinst.',
      breakdown: nz([
        { label: 'Driftskostnader', value: r.operatingCosts },
        { label: 'Tjänstebil (faktisk kostnad)', value: r.carOperatingCost },
      ]),
    },
    {
      source: 'bolaget',
      target: 'pension',
      value: r.pensionPremium,
      group: 'owner',
      flowTitle: 'Tjänstepension',
      note: 'Avdragsgill avsättning till din pension. Särskild löneskatt 24,26 % betalas (visas som skatt).',
    },
    {
      source: 'bolaget',
      target: 'skatt',
      value: r.employerContributions + r.specialPayrollTax,
      group: 'tax',
      flowTitle: 'Arbetsgivaravgifter → Skatteverket',
      note: 'Betalas av bolaget ovanpå din bruttolön (och på bilförmån).',
      breakdown: nz([
        { label: 'Arbetsgivaravgift 31,42 %', value: r.employerContributions },
        { label: 'Särskild löneskatt 24,26 %', value: r.specialPayrollTax },
      ]),
    },
    {
      source: 'bolaget',
      target: 'skatt',
      value: r.corporateTax,
      group: 'tax',
      flowTitle: 'Bolagsskatt → Skatteverket',
      note: '20,6 % bolagsskatt på vinsten efter alla avdrag.',
      breakdown: nz([{ label: 'Underlag: vinst före skatt', value: r.profitBeforeTax }]),
    },
    {
      source: 'bolaget',
      target: 'salary',
      value: r.grossSalary,
      group: 'owner',
      flowTitle: 'Bruttolön till dig',
      note: 'Beskattas hos dig som lön. Bolaget betalar dessutom arbetsgivaravgift ovanpå (egen pil).',
    },
    {
      source: 'bolaget',
      target: 'dividend',
      value: d.gross,
      group: 'owner',
      flowTitle: 'Utdelning till dig (3:12)',
      note: 'Lågbeskattad inom gränsbeloppet (20 %).',
      breakdown: nz([
        { label: 'Inom gränsbelopp (20 %)', value: d.within20 },
        { label: 'Över gränsbelopp (tjänst)', value: d.asService },
        { label: 'Över takbelopp (30 %)', value: d.asCapital30 },
      ]),
    },
    // salary split
    {
      source: 'salary',
      target: 'skatt',
      value: st.totalTax,
      group: 'tax',
      flowTitle: 'Inkomstskatt på lön → Skatteverket',
      note: 'Bolaget betalar dessutom arbetsgivaravgift på lönen (visas som egen pil).',
      breakdown: nz([
        { label: 'Kommunalskatt', value: st.municipalTax },
        { label: 'Statlig skatt 20 %', value: st.stateTax },
        { label: 'Jobbskatteavdrag', value: -st.jobbskatteavdrag },
        { label: 'Skattered. förvärvsink.', value: -st.forvCredit },
        { label: 'Public service-avgift', value: st.publicServiceFee },
        { label: 'Kyrkoavgift', value: st.churchFee },
      ]),
      related: nz([{ label: 'Arbetsgivaravgift på lönen', value: r.employerContributions }]),
    },
    {
      source: 'salary',
      target: 'owner',
      value: st.net,
      group: 'owner',
      flowTitle: 'Nettolön',
      note: 'Lön efter skatt, till ditt konto.',
    },
    // dividend split
    {
      source: 'dividend',
      target: 'skatt',
      value: d.tax,
      group: 'tax',
      flowTitle: 'Skatt på utdelning → Skatteverket',
      note: '20 % inom gränsbelopp; tjänstebeskattning över; 30 % över takbeloppet.',
      breakdown: nz([
        { label: '20 % inom gränsbelopp', value: divTaxWithin },
        { label: 'Tjänsteskatt över gränsbelopp', value: divTaxTjanst },
        { label: '30 % över takbelopp', value: divTax30 },
      ]),
    },
    {
      source: 'dividend',
      target: 'owner',
      value: d.net,
      group: 'owner',
      flowTitle: 'Netto utdelning',
      note: 'Utdelning efter skatt, till dig.',
    },
  )

  if (r.retainedInCompany > 0) {
    links.push({
      source: 'bolaget',
      target: 'retained',
      value: r.retainedInCompany,
      group: 'retain',
      flowTitle: 'Kvar i bolaget',
      note: 'Vinst efter skatt som behålls — kan delas ut senare.',
    })
  }

  return { nodes, links }
}

// ── Default scenario ──
export const defaultInputs: TaxInputs = {
  hourlyRate: 1000,
  billableHoursPerMonth: 120,
  vacation: { enabled: false, weeks: 5 },
  otherMonthlyRevenue: 0,
  grossMonthlySalary: 55000,
  municipalRate: 0.3238,
  kommunName: 'Genomsnitt',
  churchFee: 0,
  costs: [
    { id: 'c1', label: 'Kontor & abonnemang', monthlyAmount: 2000, enabled: true },
    { id: 'c2', label: 'Bokföring & revisor', monthlyAmount: 1500, enabled: true },
    { id: 'c3', label: 'Försäkring & övrigt', monthlyAmount: 1000, enabled: true },
  ],
  car: {
    enabled: false,
    valueMode: 'exact',
    formansvarde: 42000,
    driveType: 'el',
    nybilspris: 500000,
    fordonsskatt: 360,
    isSixYearsPlus: false,
    monthlyCost: 6000,
    privateFuelMonthly: 0,
  },
  pension: { enabled: false, monthlyPremium: 5000 },
  dividend: {
    enabled: true,
    method: 'huvudregel',
    omkostnadsbelopp: 100000,
    savedAllowance: 0,
    payoutMode: 'maxLowTax',
    customAnnual: 200000,
  },
}
