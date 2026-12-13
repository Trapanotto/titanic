// Selective cubic edge subdivision. Leave all registered landmarks and
// texture seams in place. Project only the new midpoints onto the curve
// between adjacent tangent planes, including the turn under the chin.
export function roundProfile(pos: number[], uv: number[], secondary: number[], index: number[]) {
  const normals = new Float32Array(pos.length)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    const u = pos[b] - pos[a],
      v = pos[b + 1] - pos[a + 1],
      w = pos[b + 2] - pos[a + 2]
    const x = pos[c] - pos[a],
      y = pos[c + 1] - pos[a + 1],
      z = pos[c + 2] - pos[a + 2]
    for (let j = i; j < i + 3; j++) {
      const k = index[j] * 3
      normals[k] += v * z - w * y
      normals[k + 1] += w * x - u * z
      normals[k + 2] += u * y - v * x
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1
    normals[i] /= len
    normals[i + 1] /= len
    normals[i + 2] /= len
  }
  const cache = new Map<number, number>()
  const edge = (i: number, j: number) => {
    const a = i * 3,
      b = j * 3
    const y = (pos[a + 1] + pos[b + 1]) * 0.5
    const z = (pos[a + 2] + pos[b + 2]) * 0.5
    if (z < -0.033 || y > 0.12 || (y > 0.043 && z > 0.062)) return -1
    const dx = pos[b] - pos[a],
      dy = pos[b + 1] - pos[a + 1],
      dz = pos[b + 2] - pos[a + 2]
    const length = dx * dx + dy * dy + dz * dz
    if (length < (y < 0.035 ? 0.000027 : 0.00011)) return -1
    const key = Math.min(i, j) * 65536 + Math.max(i, j)
    const prev = cache.get(key)
    if (prev !== undefined) return prev
    const p = pos.length / 3
    cache.set(key, p)
    const slope = (k: number) => dx * normals[k] + dy * normals[k + 1] + dz * normals[k + 2]
    const da = slope(a),
      db = slope(b)
    for (let d = 0; d < 3; d++) {
      const bend = (db * normals[b + d] - da * normals[a + d]) * 0.125
      pos.push((pos[a + d] + pos[b + d]) * 0.5 + bend)
      secondary.push((secondary[a + d] + secondary[b + d]) * 0.5)
    }
    uv.push((uv[2 * i] + uv[2 * j]) * 0.5, (uv[2 * i + 1] + uv[2 * j + 1]) * 0.5)
    return p
  }
  const tris = index.slice()
  index.length = 0
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i],
      b = tris[i + 1],
      c = tris[i + 2]
    const u = edge(a, b),
      v = edge(b, c),
      w = edge(c, a)
    // Neighbours agree on every split edge, even at the transition.
    if (u >= 0 && v >= 0 && w >= 0) index.push(a, u, w, u, b, v, w, v, c, u, v, w)
    else if (u >= 0 && v >= 0) index.push(a, u, c, u, b, v, u, v, c)
    else if (v >= 0 && w >= 0) index.push(b, v, a, v, c, w, v, w, a)
    else if (w >= 0 && u >= 0) index.push(c, w, b, w, a, u, w, u, b)
    else if (u >= 0) index.push(a, u, c, u, b, c)
    else if (v >= 0) index.push(b, v, a, v, c, a)
    else if (w >= 0) index.push(c, w, b, w, a, b)
    else index.push(a, b, c)
  }
}
