/** Progress in localStorage. What the previous version of these pages had saved is read until something new is written. */
export function store(prefix: string) {
  return {
    read(key: string, old?: string): unknown {
      for (const [area, k] of [['localStorage', prefix + key], ['localStorage', old], ['sessionStorage', old]] as const) {
        try {
          const raw = k && window[area].getItem(k)
          if (raw) return JSON.parse(raw)
        } catch { /* blocked or damaged: start fresh */ }
      }
      return null
    },
    /** False when nothing can be kept; the pages go on in memory. */
    write(key: string, value: unknown) {
      try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true } catch { return false }
    },
  }
}
export const isInt = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi
