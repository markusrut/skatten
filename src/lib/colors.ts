// Single source of truth for the semantic flow colors. The values are the
// CSS custom properties defined in index.css (which flip with the theme),
// so every consumer (controls, cards, Sankey, legend) stays in sync.
export const ACCENT = {
  income: 'var(--color-income-500)', // money into the company
  cost: 'var(--color-cost-500)', // operating costs out
  tax: 'var(--color-tax-500)', // money to Skatteverket
  owner: 'var(--color-owner-500)', // money to the owner
  retain: 'var(--color-retain-500)', // money left in the company
  hub: '#7c8aa3', // the central "Bolaget" pass-through node
} as const

export type AccentKey = keyof typeof ACCENT
/** The semantic accents controls can use (everything except the neutral hub). */
export type FlowAccent = Exclude<AccentKey, 'hub'>
