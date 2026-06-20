import { useEffect, useMemo, useRef, useState } from 'react'
import { sankey, sankeyLinkHorizontal, sankeyJustify } from 'd3-sankey'
import type { SankeyGraph, FlowGroup, SankeyDetail } from '../lib/types'
import { useMoney } from '../lib/period'

const GROUP_COLOR: Record<FlowGroup, string> = {
  income: 'var(--color-income-500)',
  cost: 'var(--color-cost-500)',
  tax: 'var(--color-tax-500)',
  owner: 'var(--color-owner-500)',
  retain: 'var(--color-retain-500)',
  hub: '#7c8aa3',
}

interface DNode {
  id: string
  label: string
  group: FlowGroup
  order?: number
  note?: string
  breakdown?: SankeyDetail[]
  x0?: number
  x1?: number
  y0?: number
  y1?: number
  value?: number
}
interface DLink {
  source: string | DNode
  target: string | DNode
  value: number
  group: FlowGroup
  flowTitle?: string
  note?: string
  breakdown?: SankeyDetail[]
  related?: SankeyDetail[]
  width?: number
  y0?: number
  y1?: number
}

interface Tip {
  x: number
  y: number
  title: string
  total: number
  group: FlowGroup
  note?: string
  breakdown?: SankeyDetail[]
  related?: SankeyDetail[]
}

export function SankeyChart({ graph, height = 480 }: { graph: SankeyGraph; height?: number }) {
  const { m, mc } = useMoney()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(900)
  const [tip, setTip] = useState<Tip | null>(null)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width
      if (w && w > 0) setWidth(Math.round(w))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const layout = useMemo(() => {
    const links = graph.links.filter((l) => l.value > 0.5)
    const usedIds = new Set<string>()
    links.forEach((l) => {
      usedIds.add(l.source)
      usedIds.add(l.target)
    })
    const nodes: DNode[] = graph.nodes.filter((n) => usedIds.has(n.id)).map((n) => ({ ...n }))
    if (nodes.length === 0 || links.length === 0) return null

    const gen = sankey<DNode, DLink>()
      .nodeId((d) => d.id)
      .nodeAlign(sankeyJustify)
      .nodeSort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .nodeWidth(13)
      .nodePadding(16)
      .extent([
        [4, 10],
        [width - 4, height - 10],
      ])
    try {
      return gen({ nodes, links: links.map((l) => ({ ...l })) as DLink[] })
    } catch {
      return null
    }
  }, [graph, height, width])

  if (!layout) {
    return (
      <div className="flex h-120 items-center justify-center text-sm text-slate-500">
        Justera reglagen för att se pengaflödet
      </div>
    )
  }

  const linkPath = sankeyLinkHorizontal<DNode, DLink>()
  const at = (e: React.MouseEvent) => {
    const r = (e.currentTarget as SVGElement).ownerSVGElement!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <div className="relative" ref={wrapRef}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ overflow: 'visible' }}>
        <defs>
          {layout.links.map((l, i) => {
            const s = l.source as DNode
            const t = l.target as DNode
            return (
              <linearGradient key={i} id={`grad-${i}`} gradientUnits="userSpaceOnUse" x1={s.x1} x2={t.x0}>
                <stop offset="0%" stopColor={GROUP_COLOR[s.group]} stopOpacity={0.3} />
                <stop offset="100%" stopColor={GROUP_COLOR[l.group]} stopOpacity={0.5} />
              </linearGradient>
            )
          })}
        </defs>

        {/* Links */}
        <g>
          {layout.links.map((l, i) => {
            const s = l.source as DNode
            const t = l.target as DNode
            return (
              <g key={i}>
                <path
                  d={linkPath(l) ?? undefined}
                  fill="none"
                  stroke={`url(#grad-${i})`}
                  strokeWidth={Math.max(1, l.width ?? 1)}
                  className="transition-opacity duration-150 hover:opacity-100"
                  opacity={tip && tip.title === (l.flowTitle ?? `${s.label} → ${t.label}`) ? 1 : 0.85}
                  onMouseMove={(e) =>
                    setTip({
                      ...at(e),
                      title: l.flowTitle ?? `${s.label} → ${t.label}`,
                      total: l.value,
                      group: l.group,
                      note: l.note,
                      breakdown: l.breakdown,
                      related: l.related,
                    })
                  }
                  onMouseLeave={() => setTip(null)}
                />
              </g>
            )
          })}
        </g>

        {/* Nodes */}
        <g>
          {layout.nodes.map((node, i) => {
            const x0 = node.x0 ?? 0
            const x1 = node.x1 ?? 0
            const y0 = node.y0 ?? 0
            const y1 = node.y1 ?? 0
            const h = Math.max(1, y1 - y0)
            const leftSide = x0 < width / 2
            const color = GROUP_COLOR[node.group]
            return (
              <g key={i}>
                <rect
                  x={x0}
                  y={y0}
                  width={x1 - x0}
                  height={h}
                  rx={3}
                  fill={color}
                  fillOpacity={0.92}
                  onMouseMove={(e) =>
                    setTip({
                      ...at(e),
                      title: node.label,
                      total: node.value ?? 0,
                      group: node.group,
                      note: node.note,
                      breakdown: node.breakdown,
                    })
                  }
                  onMouseLeave={() => setTip(null)}
                />
                <text
                  x={leftSide ? x1 + 7 : x0 - 7}
                  y={y0 + h / 2}
                  textAnchor={leftSide ? 'start' : 'end'}
                  dominantBaseline="middle"
                  className="pointer-events-none select-none"
                  fontSize={h < 13 ? 9.5 : 11}
                  fill="var(--color-slate-300)"
                >
                  <tspan fontWeight={600} fill="var(--color-slate-50)">
                    {node.label}
                  </tspan>
                  <tspan dx={6} fill="var(--color-slate-400)" className="tnum">
                    {mc(node.value ?? 0)}
                  </tspan>
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      {tip && (
        <div
          className="pointer-events-none absolute z-10 w-60 -translate-x-1/2 -translate-y-full rounded-lg border border-ink-600 bg-ink-900/97 px-3 py-2 shadow-2xl backdrop-blur-sm"
          style={{ left: Math.min(Math.max(tip.x, 124), width - 124), top: tip.y - 10 }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-slate-100">{tip.title}</span>
            <span className="tnum text-[12px] font-bold" style={{ color: GROUP_COLOR[tip.group] }}>
              {m(tip.total)}
            </span>
          </div>
          {tip.breakdown && tip.breakdown.length > 0 && (
            <div className="mt-1.5 space-y-0.5 border-t border-ink-700/70 pt-1.5">
              {tip.breakdown.map((b, i) => (
                <DetailRow key={i} label={b.label} value={b.value} fmt={m} />
              ))}
            </div>
          )}
          {tip.related && tip.related.length > 0 && (
            <div className="mt-1.5 space-y-0.5 border-t border-ink-700/70 pt-1.5">
              <div className="text-[9.5px] font-medium tracking-wider text-slate-500 uppercase">
                Relaterat
              </div>
              {tip.related.map((b, i) => (
                <DetailRow key={i} label={b.label} value={b.value} fmt={m} muted />
              ))}
            </div>
          )}
          {tip.note && <p className="mt-1.5 text-[10.5px] leading-snug text-slate-400">{tip.note}</p>}
        </div>
      )}
    </div>
  )
}

function DetailRow({
  label,
  value,
  fmt,
  muted,
}: {
  label: string
  value: number
  fmt: (v: number) => string
  muted?: boolean
}) {
  const neg = value < 0
  return (
    <div className="flex items-baseline justify-between gap-2 text-[10.5px]">
      <span className={muted ? 'text-slate-500' : 'text-slate-400'}>{label}</span>
      <span className={`tnum ${neg ? 'text-income-400' : muted ? 'text-slate-400' : 'text-slate-200'}`}>
        {neg ? '+' : ''}
        {fmt(Math.abs(value))}
      </span>
    </div>
  )
}
