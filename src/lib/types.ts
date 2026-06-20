// ── Domain model ──────────────────────────────────────────────
// Everything the user can adjust (TaxInputs) and everything the
// engine computes (TaxResult). All amounts are SEK. Inputs are
// expressed per-month where natural; the engine annualises.

export type DividendMethod = 'forenkling' | 'huvudregel'

export interface CostItem {
  id: string
  label: string
  monthlyAmount: number // SEK / month, deductible operating cost
  enabled: boolean
}

export type DriveType = 'el' | 'laddhybrid' | 'gas' | 'bensin'

export interface CarInput {
  enabled: boolean
  valueMode: 'exact' | 'estimate' // 'exact' = enter förmånsvärde directly; 'estimate' = compute from nybilspris
  formansvarde: number // SEK/year, exact annual bilförmånsvärde (valueMode === 'exact')
  driveType: DriveType // affects miljöbil-nedsättning of förmånsvärde (valueMode === 'estimate')
  nybilspris: number // SEK, list price of a comparable new car
  fordonsskatt: number // SEK/year, annual vehicle tax (added to förmånsvärde)
  isSixYearsPlus: boolean // 6+ year old car → 4×PBB price floor applies
  monthlyCost: number // SEK/month, company's real cost (lease, fuel, insurance) — deductible
  privateFuelMonthly: number // SEK/month, market value of private fuel paid by company
}

export interface PensionInput {
  enabled: boolean
  monthlyPremium: number // SEK/month tjänstepension premium
}

export interface DividendInput {
  enabled: boolean
  method: DividendMethod
  omkostnadsbelopp: number // acquisition cost basis (huvudregel räntebaserat utrymme)
  savedAllowance: number // sparat utdelningsutrymme from prior years (SEK)
  payoutMode: 'maxLowTax' | 'custom'
  customAnnual: number // requested annual dividend if payoutMode === 'custom'
}

export interface VacationInput {
  enabled: boolean
  weeks: number // each week removes 40 h from the yearly billable total
}

export interface TaxInputs {
  // Revenue
  hourlyRate: number // kr/timme
  billableHoursPerMonth: number // debiterbara timmar/månad (snitt)
  vacation: VacationInput // semester — reduces yearly billable hours
  otherMonthlyRevenue: number // kr/månad övriga intäkter

  // Salary to owner-employee
  grossMonthlySalary: number // bruttolön kr/månad

  // Personal tax context
  municipalRate: number // kommunalskatt (incl. region) as fraction, e.g. 0.32
  kommunName: string
  churchFee: number // kyrkoavgift as fraction (0 if not member)

  // Other deductible company costs
  costs: CostItem[]

  car: CarInput
  pension: PensionInput
  dividend: DividendInput
}

// ── Computed result (all annual unless noted) ─────────────────

export interface DividendBreakdown {
  gross: number
  within20: number // within gränsbelopp → 20 % kapitalskatt
  asService: number // above gränsbelopp, below tjänste-tak → taxed as tjänst
  asCapital30: number // above tjänste-tak → 30 % kapitalskatt
  tax: number
  net: number
}

export interface SalaryTaxBreakdown {
  taxableEmploymentIncome: number // gross salary + car benefit
  grundavdrag: number
  taxableAfterGrundavdrag: number
  municipalTax: number
  stateTax: number
  publicServiceFee: number
  churchFee: number
  jobbskatteavdrag: number
  forvCredit: number // allmän skattereduktion för förvärvsinkomst
  totalTax: number
  net: number // cash net salary to owner
  marginalRate: number // owner's marginal tax rate on the next krona of salary
  marginToStateTax: number // bfi − skiktgräns: >0 = over the brytpunkt (pays statlig), <0 = room left
}

export interface TaxResult {
  // Top line
  revenue: number
  revenueBilling: number // hourly rate × billable hours
  revenueOther: number

  // Deductible company costs
  operatingCosts: number // enabled cost items, annualised
  carOperatingCost: number // car real cost, deductible
  carBenefitValue: number // bilförmån value (taxable to employee, base for arbgivaravgift)
  pensionPremium: number // deductible
  specialPayrollTax: number // särskild löneskatt on pension (24.26 %)
  grossSalary: number // annual bruttolön
  employerContributions: number // arbetsgivaravgifter on (salary + car benefit)

  totalDeductibleCosts: number

  // Profit & corporate tax
  profitBeforeTax: number
  corporateTax: number
  profitAfterTax: number

  // 3:12 dividend capacity (reformed 2026 additive model)
  gransbeloppGrund: number // grundbelopp (4 × IBB)
  gransbeloppLone: number // lönebaserat utrymme (50 % of wage base − 8 IBB)
  gransbeloppRanta: number // räntebaserat utrymme
  gransbeloppThisYear: number // grund + (löne + ränta if huvudregel)
  gransbeloppTotal: number // incl. saved allowance
  maxDividendPossible: number // cash ceiling = profit after tax
  maxLowTaxedDividend: number // dividend fully within gränsbelopp (20 %)
  dividend: DividendBreakdown
  savedAllowanceCarryForward: number // unused gränsbelopp carried to next year

  // Salary taxation
  salaryTax: SalaryTaxBreakdown

  // Roll-ups (the three destinations)
  toSkatteverket: number
  toOwnerNet: number
  retainedInCompany: number
  realCostsOut: number // money that leaves for real costs (operating + car), not tax/owner

  // Diagnostics
  ownerGrossTotal: number // gross salary + gross dividend (before personal tax)
  ownerEffectiveTaxRate: number // (toOwner taxes) / ownerGrossTotal
  totalTaxWedge: number // all tax / revenue
}

// ── Sankey graph ──────────────────────────────────────────────

export type FlowGroup = 'income' | 'cost' | 'tax' | 'owner' | 'retain' | 'hub'

export interface SankeyDetail {
  label: string
  value: number
}

export interface SankeyNodeDef {
  id: string
  label: string
  group: FlowGroup
  order?: number // vertical sort key within a column (lower = higher up)
  note?: string
  breakdown?: SankeyDetail[] // components that sum to the node total
}

export interface SankeyLinkDef {
  source: string
  target: string
  value: number
  group: FlowGroup // colour = semantic destination of the flow
  flowTitle?: string // friendly tooltip title (overrides "A → B")
  note?: string // plain explanation, no amounts (so it survives period scaling)
  breakdown?: SankeyDetail[] // components that sum to the link value ("varav")
  related?: SankeyDetail[] // related amounts NOT part of this flow ("relaterat")
}

export interface SankeyGraph {
  nodes: SankeyNodeDef[]
  links: SankeyLinkDef[]
}
