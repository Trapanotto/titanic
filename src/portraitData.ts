// All six portraits use the same topology on a three-column sheet.
// Store their small registration offsets relative to the first portrait.
type Source = { v: number[][]; f: number[][]; rings: number[][]; uv: number[][][] }
function origin(face: number, component: number) {
  return 512 * (component % 2 ? Math.floor(face / 3) : face % 3)
}

export function packPortraits({ v, f, rings, uv }: Source) {
  const base = uv[0].flat()
  const offsets = uv
    .slice(1)
    .map((points, i) => points.flat().map((value, j) => value - base[j] - origin(i + 1, j)))
  return { v: v.flat(), f: f.flat(), rings, base, offsets }
}

export function portraitData(data: Source | ReturnType<typeof packPortraits>) {
  // Node tests and development use the unmodified input for the head tools.
  if ('uv' in data)
    return {
      v: data.v.flat(),
      f: data.f.flat(),
      rings: data.rings,
      uv: data.uv.map((points) => points.flat()),
    }
  const { v, f, rings, base, offsets } = data
  const uv = [base, ...offsets.map((row, i) => row.map((d, j) => d + base[j] + origin(i + 1, j)))]
  return { v, f, rings, uv }
}
