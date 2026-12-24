import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Floor } from './walk.ts'

// What the lamps and the furniture do to a floor, worked out once per room: a
// pool under each lamp, dusk towards the walls and beneath tables and chairs.
// The room's own lights are too few and too far reaching to show it. A single
// sheet a hair above the floor scales what lies under it; 0.5 leaves it as is.
export type Glow = readonly [x: number, z: number, height: number, power?: number]
export function floorLight(
  root: T.Object3D,
  f: Pick<Floor, 'blocks'>,
  W: number,
  L: number,
  lamps: Glow[],
  // How dark it gets away from every lamp, how warm the light is.
  // `mouth`: half the width of an opening in the wall at +Z or -Z.
  { dusk = 0.62, peak = 1.35, warm = [1.04, 1, 0.93], under = 0.6, y = 0.007, mouth = [0, 0] } = {},
) {
  const nx = Math.min(256, Math.ceil(W * 16)),
    nz = Math.min(320, Math.ceil(L * 16))
  const covered = new Float32Array(nx * nz)
  const cx = (x: number) => ((x + W) / (2 * W)) * nx,
    cz = (z: number) => ((z + L) / (2 * L)) * nz
  for (const [x0, x1, z0, z1] of f.blocks) {
    // Walls and casings have their own shadow line.
    for (let j = Math.max(0, Math.round(cz(z0))); j < Math.min(nz, Math.round(cz(z1))); j++)
      for (let i = Math.max(0, Math.round(cx(x0))); i < Math.min(nx, Math.round(cx(x1))); i++)
        covered[j * nx + i] = 1
  }
  // Two box passes either way make a soft penumbra.
  const blur = (n: number, m: number, a: number, b: number, r: number) => {
    const line = new Float32Array(n)
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < n; i++) line[i] = covered[i * a + j * b]
      let sum = 0
      for (let i = -r; i <= r; i++) sum += line[Math.max(0, i)]
      for (let i = 0; i < n; i++) {
        covered[i * a + j * b] = sum / (2 * r + 1)
        sum += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)]
      }
    }
  }
  for (const r of [2, 2]) {
    blur(nx, nz, 1, nx, r)
    blur(nz, nx, nx, 1, r)
  }
  const light = new Float32Array(nx * nz)
  let top = 0
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx) * 2 * W - W,
        z = ((j + 0.5) / nz) * 2 * L - L
      let sum = 0
      for (const [u, v, h, power = 1] of lamps) {
        const d = ((x - u) ** 2 + (z - v) ** 2) / (h * h)
        if (d < 12) sum += power / (1 + d) ** 2
      }
      light[j * nx + i] = sum
      top = Math.max(top, sum)
    }
  const data = new Uint8Array(nx * nz * 4)
  for (let i = 0; i < light.length; i++) {
    const x = ((i % nx) / nx) * 2 * W - W,
      z = (Math.floor(i / nx) / nz) * 2 * L - L
    const open = Math.abs(x) < mouth[Number(z > 0)]
    const wall = Math.min(W - Math.abs(x), open ? 9 : L - Math.abs(z))
    const lit = dusk + (peak - dusk) * Math.min(1, light[i] / top)
    const v = lit * (1 - under * covered[i]) * (1 - 0.42 * Math.exp(-Math.max(0, wall) / 0.45))
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.min(255, Math.round(127.5 * v * warm[c]))
    data[i * 4 + 3] = 255
  }
  const map = new T.DataTexture(data, nx, nz)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const mesh = new T.Mesh(new T.PlaneGeometry(2 * W, 2 * L), sheet(map))
  mesh.name = 'Light on the floor'
  // The first row of the data lies at the far wall.
  mesh.geometry.rotateX(-Math.PI / 2)
  const { uv } = mesh.geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  mesh.position.y = y
  mesh.renderOrder = -1
  mesh.userData.unique = mesh.userData.privateMap = true
  root.add(mesh)
  return mesh
}
// The same overhead: bright round each lamp, dusk between the beams and walls.
export function ceilingLight(root: T.Object3D, W: number, L: number, H: number, lamps: Glow[]) {
  const near = lamps.map(([x, z]): Glow => [x, z, 0.85])
  const mesh = floorLight(root, { blocks: [] }, W, L, near, { dusk: 0.72, peak: 1.22, y: H - 0.004 })
  mesh.name = 'Light on the ceiling'
  // Seen from below.
  mesh.material.side = T.BackSide
  return mesh
}
// Plain plastered walls: brighter where the lamps hang, dusk in the corners and
// along the foot. One sheet serves both sides and the end at -Z.
export function wallLight(root: T.Object3D, W: number, L: number, H: number, gap = 0.012) {
  const n = 64,
    data = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        v = (j + 0.5) / n
      const corner = Math.exp(-Math.min(u, 1 - u) / 0.07),
        foot = Math.exp(-v / 0.09),
        top = Math.exp(-(1 - v) / 0.06)
      const pool = Math.exp(-((v - 0.74) ** 2) / 0.05 - Math.min((u - 0.24) ** 2, (u - 0.76) ** 2) / 0.022)
      const lit = (0.66 + 0.22 * v + 0.42 * pool) * (1 - 0.36 * corner) * (1 - 0.3 * foot) * (1 - 0.26 * top)
      for (let c = 0; c < 3; c++) data[(j * n + i) * 4 + c] = Math.min(255, 127.5 * lit * [1.03, 1, 0.94][c])
      data[(j * n + i) * 4 + 3] = 255
    }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const walls = [
    new T.PlaneGeometry(2 * W, H).translate(0, H / 2, -L + gap),
    new T.PlaneGeometry(2 * L, H).rotateY(Math.PI / 2).translate(-W + gap, H / 2, 0),
    new T.PlaneGeometry(2 * L, H).rotateY(-Math.PI / 2).translate(W - gap, H / 2, 0),
  ]
  const mesh = new T.Mesh(mergeGeometries(walls)!, sheet(map))
  for (const g of walls) g.dispose()
  mesh.name = 'Light on the walls'
  mesh.renderOrder = -1
  mesh.userData.unique = mesh.userData.privateMap = true
  root.add(mesh)
}
// A long panelled room: every lamp throws its own pool on the wall beside it.
// The sheets stand clear of cornice and mouldings, `gap` before the wall.
export function lampWalls(
  root: T.Object3D,
  W: number,
  L: number,
  H: number,
  lamps: Glow[],
  { gap = 0.27, drop = 0.16, dusk = 0.5, peak = 1.62 } = {},
) {
  const faces: [turn: number, wide: number, deep: number][] = [
    [0, W, L],
    [Math.PI, W, L],
    [Math.PI / 2, L, W],
    [-Math.PI / 2, L, W],
  ]
  const high = 48
  for (const [turn, wide, deep] of faces) {
    const n = Math.min(256, Math.ceil(wide * 16)),
      c = Math.cos(turn),
      s = Math.sin(turn)
    const light = new Float32Array(n * high)
    let top = 0
    for (let j = 0; j < high; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 * wide - wide,
          y = ((j + 0.5) / high) * H
        let sum = 0
        for (const [x, z, , power = 1] of lamps) {
          // Seen from the wall: along it, and out into the room.
          const along = x * c - z * s - u,
            out = deep + x * s + z * c
          if (out > 5) continue
          const r2 = along * along + out * out + (H - drop - y) ** 2
          sum += (power * out) / r2 ** 1.5
        }
        light[j * n + i] = sum
        // Right under the ceiling the cornice hides the brightest spot.
        if (y < H - 0.5) top = Math.max(top, sum)
      }
    const data = new Uint8Array(n * high * 4)
    for (let i = 0; i < light.length; i++) {
      const u = (((i % n) + 0.5) / n) * 2 * wide - wide,
        y = ((Math.floor(i / n) + 0.5) / high) * H
      const corner = 1 - 0.25 * Math.exp(-(wide - Math.abs(u)) / 0.5),
        foot = 1 - 0.22 * Math.exp(-y / 0.3)
      const v = (dusk + (peak - dusk) * Math.min(1.15, light[i] / top)) * corner * foot
      for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.min(255, Math.round(127.5 * v * [1.04, 1, 0.92][k]))
      data[i * 4 + 3] = 255
    }
    const map = new T.DataTexture(data, n, high)
    map.magFilter = map.minFilter = T.LinearFilter
    map.needsUpdate = true
    const mesh = new T.Mesh(new T.PlaneGeometry(2 * (wide - gap), H), sheet(map))
    const { uv } = mesh.geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + ((uv.getX(i) - 0.5) * (wide - gap)) / wide)
    mesh.rotation.y = turn
    mesh.position.set(-s * (deep - gap), H / 2, -c * (deep - gap))
    mesh.name = 'Light on the walls'
    mesh.renderOrder = -1
    mesh.userData.unique = mesh.userData.privateMap = true
    root.add(mesh)
  }
}
// Multiplies what is already there by twice the colour of the sheet. The
// alpha of the picture is a record for the lens and stays untouched.
export function sheet(map: T.Texture | null) {
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
    blending: T.CustomBlending,
    blendSrc: T.DstColorFactor,
    blendDst: T.SrcColorFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  })
}
