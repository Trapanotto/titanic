import * as T from 'three'
import { fabric } from './cast.ts'
import { costumes, pi, clamp } from './craft.ts'
import { nap, napInSun, woven } from './weave.ts'
const material = new T.MeshStandardMaterial({
  map: costumes[3],
  roughness: 0.86,
})
material.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_fragment_end>', napInSun)
    .replace('#include <map_fragment>', '\nvec3 c=texture2D(map,vMapUv).rgb;' + nap)
}
const close = material.clone()
close.onBeforeCompile = material.onBeforeCompile
const tailored = woven(close, true)
const known = new Map<number, T.BufferGeometry>()
export function sleeve(arm: T.Group, id: number, s: number, distant = false, tint?: number) {
  const key = (distant ? 100 : 0) + id * 2 + (s + 1) / 2
  const lady = id === 1
  let geo = known.get(key)
  if (!geo) {
    const pos: number[] = [],
      uv: number[] = [],
      ind: number[] = [],
      weights: number[] = [],
      bones: number[] = []
    // Width, depth, and lateral drift of the sleeve, shoulder to cuff.
    const shape = new T.CatmullRomCurve3([
      new T.Vector3(0.004, 0.008, -0.041),
      new T.Vector3(0.058, 0.077, -0.021),
      new T.Vector3(0.069, 0.09, -0.004),
      new T.Vector3(0.067, 0.087, 0.009),
      new T.Vector3(0.062, 0.073, 0.017),
      new T.Vector3(0.059, 0.066, 0.025),
      new T.Vector3(0.054, 0.059, 0.031),
      new T.Vector3(0.053, 0.057, 0.034),
      new T.Vector3(0.052, 0.056, 0.038),
      new T.Vector3(0.049, 0.052, 0.04),
      new T.Vector3(0.046, 0.05, 0.044),
      new T.Vector3(0.045, 0.047, 0.046),
      new T.Vector3(0.047, 0.05, 0.046),
      new T.Vector3(0.029, 0.03, 0.046),
    ])
    const n = distant ? 8 : 28,
      rows = distant ? 13 : 48
    for (let i = 0; i <= rows; i++) {
      const v = i / rows,
        y = 0.081 - v * 0.615,
        shapeAt = shape.getPoint(v)
      const bend = clamp((-y - 0.191) / 0.169)
      const t = bend * bend * (3 - 2 * bend)
      const u = v * (0.87 + 0.13 * v)
      const xPixels = lady
        ? 146 + 47 * u + 20 * u ** 3
        : id === 3
          ? 164 + 51 * u
          : id === 2
            ? 144 + 55 * u
            : id === 5 || id === 0
              ? 172 + 42 * u
              : 153 + 56 * u
      const start = id === 2 ? 106 : lady ? 62 : id === 3 ? 105 : id === 5 || id === 0 ? 100 : 88
      const vs = start + u * (496 - start)
      for (let j = 0; j <= n; j++) {
        const a = (j * pi * 2) / n,
          delta = Math.sin(a)
        const p = pos.length / 3
        const pleat =
          0.0038 * Math.sin(a * 11 + 0.53 * Math.sin(v * 23)) * Math.exp(-(((v - 0.154) / 0.151) ** 2))
        const crease =
          (0.0011 + 0.0037 * Math.exp(-(((v - 0.59) / 0.116) ** 2))) *
          Math.sin(v * 55 + 2 * Math.sin(a * 2 + v * 6))
        const seam = 0.0023 * Math.exp(-((delta - 0.11) ** 2) / 0.014)
        const strength = id === 4 ? 1 - clamp((v - 0.656) / 0.088) : 1
        const roll =
          id === 4
            ? 0.005 * Math.exp(-(((v - 0.626) / 0.063) ** 2)) * (1.12 + Math.sin(v * 130 + Math.cos(a)))
            : 0
        const tailoring = Math.cos(a + 0.46) * Math.exp(-(((v - 0.37) / 0.24) ** 2))
        const drapeAtElbow =
          0.0032 * Math.exp(-(((v - 0.625) / 0.098) ** 2)) * Math.sin(81 * v + s * Math.cos(a) * 3.3)
        const extra =
          strength *
            (crease +
              0.0025 * tailoring +
              drapeAtElbow +
              (lady ? pleat + 0.009 * Math.exp(-(((v - 0.135) / 0.101) ** 2)) : 0) +
              seam) +
          roll
        // A gentleman's sleeve is cut close: full at the seam, slim above the elbow.
        const slim = lady ? 1 : 1 - 0.13 * Math.exp(-(((v - 0.3) / 0.22) ** 2))
        const reduction = slim * (id === 4 ? 1 - 0.389 * clamp((v - 0.74) / 0.216) : lady ? 0.924 : 1)
        const armWidth = shapeAt.x * reduction
        const armDepth =
          shapeAt.y * slim * (id === 4 ? 1 - 0.284 * clamp((v - 0.76) / 0.223) : lady ? 0.929 : 1)
        pos.push(s * shapeAt.z + delta * (armWidth + extra), y, Math.cos(a) * (armDepth + extra))
        // Turn the photographed panel around the outside of the sleeve.
        // The front and profile retain their own grain on the exposed arm.
        const grain = Math.sin(a - 0.73 * s) * 0.79 + 0.21 * delta
        const tex = 256 + s * xPixels + grain * (lady ? 25 - 9 * u : id === 2 ? 16 : 21)
        const drape =
          Math.sin(v * pi) * ((lady ? 18 : 9) * Math.cos(a + v * 3.4) + 3 * Math.sin(a * 2 + v * 7))
        const skinFade = id === 4 ? T.MathUtils.smoothstep(v, 0.727, 0.947) : 0
        const face = Math.cos(a)
        const wristX = (s < 0 ? 537 : 994) + 9 * delta + 3 * face
        const u0 = (id % 3) * 512 + tex,
          v0 = vs + drape + (id > 2 ? 512 : 0)
        // Remap both sides to their own patch of bare forearm; keep the
        // UVs on skin all the way to the narrowing wrist.
        const inside = id === 4 ? T.MathUtils.smoothstep(v, 0.685, 0.799) : 0
        const skinU = s === -1 ? 548 + 18 * delta : 983 + 17 * delta
        const skinV = 837 + (v - 0.685) * 485 + 5 * face
        const sample = (1 - inside) * u0 + inside * skinU
        const blend = skinFade
        uv.push(
          ((1 - blend) * sample + blend * wristX) / 1536,
          1 - ((1 - inside) * v0 + inside * skinV) / 1024,
        )
        weights.push(1 - t, t, 0, 0)
        bones.push(0, 1, 0, 0)
        if (i && j) ind.push(p - n - 2, p, p - n - 1, p - n - 2, p - 1, p)
      }
    }
    geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    geo.setIndex(ind)
    geo.computeVertexNormals()
    const seam = new T.Vector3()
    const normal = geo.attributes.normal
    for (let start = 0; start < pos.length / 3; start += n + 1) {
      seam.fromBufferAttribute(normal, start)
      seam.add(new T.Vector3().fromBufferAttribute(normal, start + n)).normalize()
      normal.setXYZ(start, seam.x, seam.y, seam.z)
      normal.setXYZ(start + n, seam.x, seam.y, seam.z)
    }
    known.set(key, geo)
  }
  const skin = new T.SkinnedMesh(geo, fabric(distant ? material : tailored, tint))
  const main = new T.Bone(),
    elbow = new T.Bone()
  elbow.position.set(s * 0.032, -0.281, 0.004)
  main.add(elbow)
  skin.add(main)
  const rig = new T.Skeleton([main, elbow])
  skin.bind(rig)
  skin.castShadow = skin.receiveShadow = true
  arm.add(skin)
  return elbow
}
