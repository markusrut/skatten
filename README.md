# Skatten

Interactive money-flow visualizer for a **single-owner Swedish AB** (fåmansföretag),
income year **2026**. Drag the levers and watch how billing, salary, dividends, costs
and the 3:12 rules move money from invoices → Skatteverket → you.

## Features

- **Live Sankey flow** — Intäkt → Bolaget → operating costs, employer fees, corporate
  tax, salary, dividend, pension and retained earnings, each split into tax vs. net.
  Hover any flow for a breakdown (e.g. income tax split into kommunal/statlig, with
  arbetsgivaravgift shown as related info).
- **KPI cards + itemized breakdown** that reconcile to the krona.
- **Adjustable inputs**, grouped into *Intäkter*, *Bolagets kostnader* and *Uttag till dig*:
  - Billing: hourly rate, billable hours, vacation weeks (−40 h/week off the yearly total)
  - Salary, with a brytpunkt meter (how far over/under the statlig-skatt threshold)
  - Kommun picker / kommunalskatt, kyrkoavgift
  - Operating costs (add/remove), company car, occupational pension
  - Dividend via the **reformed 2026 3:12 rules** (förenklings- vs huvudregeln)
- **Company car (bilförmån)** — enter the exact value from Skatteverket's calculator, or
  estimate from list price with the **miljöbil reduction** per fuel type (el/laddhybrid/gas).
- **Per-year / per-month** toggle, **light/dark** theme, and **collapsible sections** —
  all persisted to `localStorage`.

## Tax model

Constants are for **income year 2026**, verified against Skatteverket (SKV 433), the 3:12
reform (SFS 2025:1361), the strengthened jobbskatteavdrag (prop. 2025/26:32) and the
bilförmån rules (prop. 2020/21:156, 61 kap. 8 a § IL). Assumes the owner is under 66,
100 % sole owner of one AB, with only employment income. **This is an estimate, not tax
advice.**

## Develop

```bash
npm install
npm run dev      # start the dev server
npm run build    # typecheck + production build
npm run preview  # preview the production build
```

Built with React 19, Vite, TypeScript, Tailwind CSS v4 and d3-sankey.
