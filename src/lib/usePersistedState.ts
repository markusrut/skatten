import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

interface Options<T> {
  /** How to read the stored string. Defaults to JSON.parse. */
  parse?: (raw: string) => T
  /** How to write the value. Defaults to JSON.stringify. */
  serialize?: (value: T) => string
}

/** Codec for storing short string enums verbatim (no JSON quoting). */
export function rawString<T extends string>(): Options<T> {
  return { parse: (r) => r as T, serialize: (v) => v }
}

/**
 * useState mirrored to localStorage. Reads once on mount, writes on change.
 * All storage access is wrapped in try/catch so private-mode / quota errors
 * degrade to plain in-memory state.
 */
export function usePersistedState<T>(
  key: string,
  initial: T | (() => T),
  { parse, serialize }: Options<T> = {},
): [T, Dispatch<SetStateAction<T>>] {
  const read = parse ?? ((raw) => JSON.parse(raw) as T)
  const write = serialize ?? ((value) => JSON.stringify(value))

  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw != null) return read(raw)
    } catch {
      /* ignore */
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, write(state))
    } catch {
      /* ignore */
    }
  }, [key, state])

  return [state, setState]
}
