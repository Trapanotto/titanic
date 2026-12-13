import * as T from 'three'
import type { Member } from './cast.ts'
import { Craft, finish, pi, group, rng, brass, sides } from './craft.ts'

export function bonnet(parent: T.Group, m: Member) {
  const sailor = m.hat === 'sailor',
    plume = m.hat === 'plume',
    brown = m.hatTone === 0x6c3b24
  const band = m.ribbon
  const linen = m.hatTone
  const crown = group(parent, -0.008, 0.192, -0.004)
  crown.rotation.set(sailor ? -0.012 : -0.057, brown ? -0.71 : 0.09, sailor ? 0.026 : brown ? 0.17 : -0.121)
  crown.scale.set(
    sailor ? 0.752 : brown ? 0.88 : 1,
    sailor ? 0.74 : brown ? 0.91 : 1,
    sailor ? 0.784 : brown ? 0.931 : 1,
  )
  const k = new Craft(),
    rand = rng(87)
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const radial = 10,
    sectors = 90
  for (let j = 0; j <= radial; j++)
    for (let i = 0; i <= sectors; i++) {
      const a = (2 * i * pi) / sectors,
        v = j / radial,
        r = 0.078 + 0.158 * v
      const y =
        0.014 * Math.sin(2 * a - 0.77) * v * v + 0.006 * Math.cos(a * 3) * v * v - 0.009 * v + 0.017 * v ** 5
      const n = pos.length / 3
      pos.push(r * Math.sin(a), y, r * Math.cos(a) * 0.91)
      uv.push((i / sectors) * 13, v * 2)
      if (i && j) idx.push(n - sectors - 2, n - sectors - 1, n, n - sectors - 2, n, n - 1)
      if (j === radial && i) {
        const [x0, y0, z0, x, y, z] = pos.slice(-6)
        k.rod(band ?? '26', [x0, y0, z0], [x, y, z], 0.003, 6)
      }
    }
  const brim = new T.BufferGeometry()
  brim.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  brim.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  brim.setIndex(idx)
  brim.computeVertexNormals()
  const straw = finish(linen ?? '25/1/1')
  straw.side = T.DoubleSide
  const brimMesh = new T.Mesh(brim, straw)
  brimMesh.castShadow = brimMesh.receiveShadow = true
  crown.add(brimMesh)
  k.tube(linen ?? '25/8/1', 0, 0.041, 0, 0.124, 0.095, 0.902, 64, 0, 0, 0, 1.06)
  k.ball(linen ?? '25/6/3', 0, 0.089, 0, 0.112, 0.012, 0.12)
  k.tube(band ?? '26/5/1', 0, 0.028, 0, 0.128, 0.055, 0.964, 64, 0, 0, 0, 1.064)
  for (let i = 0; i < 4; i++)
    k.tube(band ?? '26/6/1', 0, 0.008 + i * 0.013, 0, 0.129 - i * 0.0013, 0.009, 0.982, 64, 0, 0, 0, 1.065)
  const ornament = new Craft()
  if (sailor)
    for (const s of sides) {
      ornament.ball(band ?? 0xd4c4ac, 0.087, 0.033, 0.106 + s * 0.033, 0.041, 0.027, 0.034)
      ornament.box(brass, 0.117, 0.033, 0.103, 0.015, 0.018, 0.015)
    }
  if (!sailor) {
    const petals = new T.PlaneGeometry(1, 1, 6, 4)
    const silk = [band ?? '26', '28'].map((tone) => {
      const cloth = finish(tone).clone()
      cloth.side = T.DoubleSide
      return cloth
    })
    const p = petals.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i) + 0.5
      p.setXYZ(
        i,
        x * (0.25 + 0.75 * Math.sin(y * 1.88)),
        y * (1 - 0.52 * x * x),
        0.52 * y - 0.79 * y * y + 0.39 * x * x,
      )
    }
    petals.computeVertexNormals()
    for (let j = 0; j < 4; j++) {
      const cx = 0.089 + (j % 2) * 0.052,
        cy = 0.053 + Math.floor(j / 2) * 0.045,
        cz = 0.116 - (j % 2) * 0.043
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4
        const r = 0.011 + 0.036 * Math.sqrt((i + 1) / 21)
        ornament.put(
          petals,
          silk[j === 1 ? 1 : 0],
          [cx, cy, cz + 0.025 - (0.016 * i) / 21],
          [r * 1.111, r, r],
          [0.836 * (1 - i / 21), 0.58 + rand() * 0.131, a],
        )
      }
      ornament.ball(brass, cx, cy, cz + 0.029, 0.005)
    }
    // The rachis and barbs use a tapered triangular section without end
    // caps. Each feather keeps all 94 filaments and its curved silhouette.
    const quill = plume ? new T.CylinderGeometry(0.28, 1, 1, 3, 1, true) : undefined
    function strand(color: T.Material, p: T.Vector3, q: T.Vector3, thickness: number) {
      const d = q.clone().sub(p)
      const len = d.length()
      if (len < 1e-6) return
      ornament.put(
        quill!,
        color,
        p.clone().lerp(q, 0.5).toArray(),
        [thickness, len, thickness],
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()),
      )
    }
    for (let j = 0; j < (plume ? 7 : 0); j++) {
      const s = j < 4 ? 1 : -1
      const c = new T.CubicBezierCurve3(
        new T.Vector3(s * 0.072, 0.032, 0.061),
        new T.Vector3(s * (0.111 + rand() * 0.037), 0.179, 0.08),
        new T.Vector3(s * 0.228, 0.184, 0.017),
        new T.Vector3(s * (0.173 + rand() * 0.043), 0.039 + rand() * 0.088, 0.014 - j * 0.013),
      )
      for (let i = 0; i < 47; i++) {
        const u = i / 47,
          p = c.getPoint(u),
          q = c.getPoint(u + 1 / 47)
        const color = silk[j % 3 === 1 ? 1 : 0]
        strand(color, p, q, 0.0022)
        for (const a of sides) {
          const length = Math.sin(u * pi) * (0.024 + 0.007 * rand())
          const dest = c.getPoint(Math.min(1, u + 0.117))
          dest.z += a * length
          dest.y += length * 0.64
          strand(color, p, dest, 0.002)
        }
      }
    }
  }
  k.merge(ornament)
  k.bake(crown)
}
