import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Small "ⓘ" affordance. Click to open a popover with an explanation.
 * Rendered through a portal so the scrollable sidebar can't clip it.
 */
export function InfoTip({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    if (!open) return
    const update = () => {
      const r = btnRef.current?.getBoundingClientRect()
      if (r) setPos({ top: r.bottom + 6, left: r.left })
    }
    update()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open])

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="inline-grid h-3.5 w-3.5 shrink-0 translate-y-px place-items-center rounded-full border border-slate-500 text-[9px] font-bold text-slate-400 transition-colors hover:border-slate-300 hover:text-slate-100"
        style={{ fontFamily: 'Georgia, serif' }}
        aria-label={`Förklaring: ${title}`}
      >
        i
      </button>
      {open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <div
              className="fixed z-50 w-72 rounded-xl border border-ink-600 bg-ink-850 p-3 shadow-2xl"
              style={{
                top: Math.min(pos.top, window.innerHeight - 16),
                left: Math.max(8, Math.min(pos.left, window.innerWidth - 296)),
              }}
            >
              <div className="mb-1 text-[12px] font-semibold text-slate-100">{title}</div>
              <div className="space-y-1.5 text-[11.5px] leading-relaxed text-slate-400">
                {children}
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  )
}
