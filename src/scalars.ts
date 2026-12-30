export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function clamp(x: number, l = 0, h = 1) {
  return Math.min(h, Math.max(l, x))
}
