/** Everything the visit remembers, one JSON value per key. */
const P = 'titanic.tour.'
export function load<T>(k: string, or: T): T {
  try { const v = localStorage.getItem(P + k); return v === null ? or : (JSON.parse(v) as T) } catch { return or }
}
export function save(k: string, v: unknown) { try { localStorage.setItem(P + k, JSON.stringify(v)) } catch { /* private mode */ } }
export const KEYS = ['missions', 'travels', 'journal', 'draft', 'pins', 'view'] as const
export function download(name: string, data: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
