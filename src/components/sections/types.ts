import type { TaxInputs, TaxResult } from '../../lib/types'

/** Common props every control section receives from App. */
export interface SectionProps {
  inputs: TaxInputs
  result: TaxResult
  /** Shallow-merge a partial update into the inputs. */
  patch: (p: Partial<TaxInputs>) => void
  collapsed: boolean
  /** Set this section's collapsed state (used by the header and feature toggles). */
  setCollapsed: (v: boolean) => void
}
