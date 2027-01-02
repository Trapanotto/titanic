export const descents = [
  { bow: [1, 1, 1, 1, 1, 1], stern: [1, 1, 1, 1, 1, 1], limit: 1 },
  { bow: [2, 2, 1, 2, 1], stern: [1, 2, 2, 1, 2], limit: 1 },
  { bow: [1, 3, 2, 3, 1], stern: [2, 1, 3, 1, 3], limit: 2 },
]
export type End = 'bow' | 'stern'
export function lowering(level: number, moves: End[]) {
  const stage = descents[level]
  const taken = { bow: 0, stern: 0 }
  const depth = { bow: 0, stern: 0 }
  const total = stage.bow.reduce((a, b) => a + b, 0)
  function step(end: End) {
    return stage[end][taken[end]] ?? 0
  }
  function safe(end: End) {
    const other = end === 'bow' ? 'stern' : 'bow'
    return step(end) > 0 && Math.abs(depth[end] + step(end) - depth[other]) <= stage.limit
  }
  const path: End[] = []
  for (const end of moves) {
    if ((end !== 'bow' && end !== 'stern') || !safe(end)) break
    depth[end] += step(end)
    taken[end]++
    path.push(end)
  }
  return {
    depth,
    total,
    limit: stage.limit,
    step,
    safe,
    path,
    landed: depth.bow === total && depth.stern === total,
  }
}
