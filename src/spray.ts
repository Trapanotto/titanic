import * as T from 'three'
import { lamp } from './lampList.ts'
import { rng, pi } from './craft.ts'
import { levels } from './catalog.ts'
import { oceanY } from './waterView.ts'
import { burstAt, flashAt } from './rockets.ts'
import { fadeAt, filmFrame } from './sequence.ts'
import { calved, toWorld, whitewater } from './whitewater.ts'

function shard() {
  const g = new T.IcosahedronGeometry(1, 1),
    p = g.getAttribute('position')
  // Broken along flat planes: every point beyond one is set back on to it.
  const cuts = [
    [0.8, 0.5, 0.33, 0.5],
    [-0.7, 0.62, -0.35, 0.55],
    [0.1, -0.86, 0.5, 0.46],
    [-0.45, -0.2, 0.87, 0.52],
    [0.35, 0.1, -0.93, 0.5],
    [-0.9, -0.4, 0.17, 0.58],
  ]
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const r = 0.8 + 0.3 * Math.sin(x * 5.1 + z * 3) * Math.cos(y * 4.3 - z * 2)
    const v = [x * r, y * r, z * r]
    for (const [a, b, c, d] of cuts) {
      const over = a * v[0] + b * v[1] + c * v[2] - d
      if (over > 0) [v[0], v[1], v[2]] = [v[0] - a * over, v[1] - b * over, v[2] - c * over]
    }
    p.setXYZ(i, v[0], v[1], v[2])
  }
  // Every broken face has its own depth of blue.
  const tone = rng(73),
    color = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i += 3) {
    const v = 0.5 + 0.5 * tone()
    for (let j = 0; j < 3; j++) color.set([v * 0.86, v * 0.96, v], (i + j) * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  return g
}
// Rebuild trajectories analytically at the chosen film time, including reverse seeks.
export function splash(scene: T.Scene) {
  // Keep the light count stable for compiled shaders. Debris, foam and
  // their trajectories are only needed if the film is actually played.
  const flare = lamp(new T.PointLight(0xffb369, 0, 55))
  scene.add(flare)
  let effects: ReturnType<typeof filmSpray> | undefined
  let playing = false
  return (t: number, film: boolean, bow?: T.Matrix4) => {
    if (!film && !playing) return
    effects ??= filmSpray(scene, flare)
    playing = film
    if (bow) effects.rubble.matrix.copy(bow)
    effects(t, film)
  }
}

function filmSpray(scene: T.Scene, flare: T.PointLight) {
  const rand = rng(1912)
  const spray = whitewater(scene)
  const paths = Array.from({ length: 3100 }, () => ({
    phase: rand(),
    x: rand() * 2 - 1,
    d: rand() * 2 - 1,
    h: 0.22 + rand() * 0.9,
    v: rand() * 2 - 1,
  }))
  const fragments = new T.InstancedMesh(
    shard(),
    new T.MeshStandardMaterial({
      color: 0xe6f2fa,
      roughness: 0.6,
      flatShading: true,
      vertexColors: true,
      // Light goes through ice. No face of it is ever black.
      emissive: 0x0e1a28,
    }),
    1700,
  )
  fragments.frustumCulled = false
  scene.add(fragments)
  // What the berg drops over the rail as it passes: lumps that slide, turn and
  // come to rest on the boat deck. Survivors told of playing football with them.
  const rubble = new T.InstancedMesh(fragments.geometry, fragments.material, 990)
  rubble.frustumCulled = false
  rubble.receiveShadow = rubble.castShadow = true
  rubble.visible = false
  // Follows the forward half of the ship.
  rubble.matrixAutoUpdate = false
  scene.add(rubble)
  // Flotsam is deterministic in film time, including the transition from
  // rotational free fall to buoyancy on the same waves as the lifeboats.
  const timber = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.51 }),
    270,
  )
  timber.frustumCulled = false
  timber.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < timber.count; i++)
    timber.setColorAt(i, new T.Color([0x906443, 0xe1c7a5, 0x755038, 0xa37655, 0xe9e2ce][i % 5]))
  scene.add(timber)
  const m = new T.Object3D()
  const family = 9
  const own = (i: number) => paths[(i * 7 + 13) % paths.length].phase
  // Blocks, slabs, splinters and flakes.
  const shapes = [
    [1.15, 0.8, 1],
    [1.5, 0.42, 1.05],
    [0.5, 0.45, 1.65],
    [1, 0.25, 1.3],
    [0.85, 0.95, 0.7],
  ]
  // Film time, place on the forward half, strength.
  const arcs = [
    [55.05, -17.6, 19.4, -8, 1],
    [55.42, -17, 21.6, -2, 0.7],
    [55.95, -17.4, 18.2, -9, 0.6],
    [55.2, -16.6, 16.2, -11, 0.8],
    [55.68, -17.2, 20.6, -5, 0.8],
    [56.2, -16.8, 17.4, -10, 0.7],
    [56.8, -17.2, 20.2, -7, 0.9],
    [57.5, -16.9, 18.6, -9, 0.6],
  ]
  const each = 34,
    up = new T.Vector3(0, 1, 0)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: new T.Color(3.4, 1.7, 0.6) }),
    arcs.length * each,
  )
  sparks.frustumCulled = false
  sparks.visible = false
  scene.add(sparks)
  const burst = new T.Vector3()
  const update = (t: number, film: boolean) => {
    spray(t, film)
    rubble.visible = film && t > 15 && t < 21
    if (rubble.visible) {
      for (let n = 0; n < rubble.count; n++) {
        // Every lump is followed by the splinters it bursts into on the planks.
        const chip = n % family,
          i = n - chip,
          own = paths[n + 900]
        const q = paths[i / family + 300]
        const x = 5 + 50 * q.phase
        // The flank that overhangs the rail runs some thirty metres ahead of the
        // middle of the berg.
        const born = 13 + (76 - x) / 11.4 + q.v * 0.5
        const height = 0.5 + 2.1 * q.h,
          falls = Math.sqrt((2 * height) / 9.81)
        const age = t - born,
          down = Math.max(0, age - falls)
        const size = 0.06 + 0.24 * (q.d * 0.5 + 0.5) ** 3
        const shape = shapes[n % shapes.length]
        const slide = 1 - Math.exp(-down * 3.2)
        const bounce = Math.abs(Math.sin(down * 11)) * 0.16 * Math.exp(-down * 5)
        m.position.set(
          x - slide * (0.5 + q.h),
          levels[0] + size * 0.45 + bounce + Math.max(0, height - 4.905 * Math.max(0, age) ** 2),
          12.9 - 1.3 * q.h * Math.min(1, age / falls) - slide * (0.4 + 2.6 * q.phase * q.h),
        )
        if (chip) {
          // Thrown out flat along the deck, hopping once or twice.
          const reach =
            (0.3 + 3.4 * own.phase ** 2) * (0.5 + size * 1.6) * (1 - Math.exp(-down * (2.2 + own.h)))
          const course = own.x * pi
          const hop = Math.abs(Math.sin(down * (6 + 5 * own.h))) * 0.5 * own.h * Math.exp(-down * 3.4)
          const grain = (0.012 + 0.11 * own.phase ** 1.5 * own.h) * (0.6 + size)
          m.position.set(
            x + Math.cos(course) * reach,
            levels[0] + grain * 0.3 + hop,
            Math.max(9.4, Math.min(13.5, m.position.z + Math.sin(course) * reach)),
          )
          m.rotation.set(n + down * 6 * own.v * Math.exp(-down), n * 1.7, own.d * 3)
          m.scale.set(grain * shape[0], grain * shape[1], grain * shape[2])
          if (down <= 0) m.scale.setScalar(0)
          m.updateMatrix()
          rubble.setMatrixAt(n, m.matrix)
          continue
        }
        const spin = Math.min(age, falls) + slide * 0.7
        m.rotation.set(i + spin * 4 * q.v, i * 2.1, spin * 5 * q.x)
        m.scale.set(size * shape[0], size * shape[1], size * shape[2])
        if (age < 0) m.scale.setScalar(0)
        m.updateMatrix()
        rubble.setMatrixAt(n, m.matrix)
      }
      rubble.instanceMatrix.needsUpdate = true
    }
    timber.visible = film && t > 55
    if (timber.visible) {
      for (let i = 0; i < timber.count; i++) {
        const p = paths[i],
          last = i > 141,
          late = i > 195
        const age = t - (late ? 70.9 : last ? 66.4 : 55.02) - p.phase * (last ? 2.12 : 2.58)
        const startH = late ? 0.05 : last ? 0.63 : 2.55 + p.h * 6.175
        const v = last ? 0.4 : 1.26 * p.h
        const impact = (v + Math.sqrt(v * v + 19.62 * startH)) / 9.81
        const drift = Math.max(0, age - impact),
          flight = Math.min(impact, Math.max(0, age))
        const x =
          (late ? -44 : last ? -60 : -18) +
          p.x * (late ? 13 : last ? 7 : 4.31) +
          flight * p.v * 3.41 +
          Math.sqrt(drift) * p.x * 2.38
        const z = late
          ? -15 + p.d * 9 + Math.sqrt(drift) * p.v
          : (i % 2 === 0 ? 1 : -1) * (12.8 + 3.97 * p.d + flight * p.h * 4.196 + Math.sqrt(drift) * 2.65)
        const surface = 0.027 + oceanY(x, z, t) * 0.19
        const height =
          age < impact
            ? startH + v * flight - 4.905 * flight ** 2
            : surface + 0.183 * Math.sin(drift * 8) * Math.exp(-drift * 2.84)
        const roll = fadeAt(0, 0.265, drift)
        m.position.set(x, height, z)
        m.rotation.set(
          (0.8 * flight + p.d) * (1 - roll) + 0.087 * Math.sin(t * 1.17 + i),
          i + flight * p.v + drift * 0.073,
          (p.x * 2 + flight) * (1 - roll) + 0.061 * Math.cos(i + t * 1.62),
        )
        const scale = age > 0 ? 0.73 + 0.49 * p.h : 0
        m.scale.set(
          scale * (i % 5 === 0 ? 1.332 : 0.689),
          scale * 0.063,
          scale * (i % 8 === 0 ? 0.518 : 0.151),
        )
        m.updateMatrix()
        timber.setMatrixAt(i, m.matrix)
      }
      timber.instanceMatrix.needsUpdate = true
    }
    fragments.visible = film && t >= 13.1 && t < 20.9
    // Severed mains arc in the tear: each strikes at once, glows out within a
    // few tenths and throws a handful of sparks.
    let glow = 0
    sparks.visible = film && t > arcs[0][0] && t < 58.6
    if (sparks.visible) {
      const { bow } = filmFrame(t)
      for (const [i, [at, x, y, z, force]] of arcs.entries()) {
        const age = t - at
        const p = toWorld(bow, x, y)
        if (age > 0) {
          const now = force * Math.exp(-age * 5) * (0.8 + 0.2 * Math.sin(age * 90))
          if (now > glow * 0.5) flare.position.set(p.x + 1.2, p.y + 1.6, z * 1.12)
          glow += now
        }
        for (let j = 0; j < each; j++) {
          const q = paths[i * each + j + 700],
            n = i * each + j,
            life = 0.35 + 0.75 * q.phase
          m.scale.setScalar(0)
          if (age > 0 && age < life) {
            const from = toWorld(filmFrame(at).bow, x, y),
              run = (1 - Math.exp(-age * 2.4)) / 2.4
            const speed: [number, number, number] = [5.5 * q.x, 1.5 + 5.5 * q.h, 5.5 * q.v]
            m.position.set(
              from.x + speed[0] * run,
              from.y + speed[1] * run - 4.4 * age * age,
              z + speed[2] * run,
            )
            const v = new T.Vector3(...speed).multiplyScalar(Math.exp(-age * 2.4))
            v.y -= 8.8 * age
            m.quaternion.setFromUnitVectors(up, v.clone().normalize())
            const thin = 0.032 * (1 - (age / life) ** 2)
            m.scale.set(thin, 0.03 + v.length() * 0.016, thin)
          }
          m.updateMatrix()
          sparks.setMatrixAt(n, m.matrix)
        }
      }
      sparks.instanceMatrix.needsUpdate = true
    }
    // Between the arcs the same lamp gives the torn end a cool edge.
    const cool = film && t > 54.94 && t < 61 && glow < 0.04
    flare.color.setHex(cool ? 0x9dbcf2 : 0xffb369)
    if (cool) flare.position.set(-9, 25, -19)
    flare.intensity = film ? (cool ? 60 * (1 - glow / 0.04) : Math.min(1, glow) * 24) : 0
    // Until then it is the light of the distress rockets.
    const lit = film && t < 54 && burstAt(t, burst)
    flare.distance = lit ? 0 : 55
    if (lit) {
      flare.color.setHex(0xe9efff)
      flare.position.copy(burst)
      flare.intensity = 2600 * flashAt(t)
    }
    if (!film) return
    if (fragments.visible) {
      for (let i = 0; i < fragments.count; i++) {
        const q = paths[i],
          // A first avalanche at the blow, then a steady fall along the plates.
          born = 13.15 + (i % 5 < 2 ? 0.9 * q.phase ** 1.6 : q.phase * 5.6),
          age = t - born,
          from = filmFrame(born)
        // Broken from the buttress as it grinds past, then carried with it.
        const left = age * 11.4 * 0.9
        const high = 2 + 13 * own(i + 5) ** 1.4
        const y = high + age * 2 * q.v - age * age * 4.9
        // The great ones are blocks. Thin slabs of that size look like paper.
        const shape = shapes[i % 11 ? i % shapes.length : i % 2 ? 0 : 4]
        const block = calved[i]
        if (block) {
          // One of the great blocks. It leaves the flank in time to strike its place.
          const now = filmFrame(t),
            fall = 1.5,
            since = t - block.strikes + fall
          m.position.set(
            now.ice + block.along * Math.min(1, 0.45 + since * 0.37),
            4.905 * (fall ** 2 - since ** 2),
            now.iceZ + block.out,
          )
          m.rotation.set(i + since * 1.7, i * 2 + since, since * 1.3)
          const r = since > 0 && since < fall + 0.05 ? 1.5 * block.size * fadeAt(0, 0.15, since) : 0
          m.scale.set(r * shape[0], r * shape[1], r * shape[2])
          m.updateMatrix()
          fragments.setMatrixAt(i, m.matrix)
          continue
        }
        m.position.set(
          from.ice - left + q.d * 6,
          y,
          from.iceZ + 0.8 + 0.42 * Math.max(0, high - 7) + q.x * 0.8 + age * 1.5 * q.h,
        )
        m.rotation.set(i + age * 5 * q.v, i * 2 + age * 3 * q.x, age * 4 * q.d)
        const r =
          age > 0 && y > -0.4
            ? (i % 230 === 0
                ? 1 + 0.7 * q.h
                : i % 11 === 0
                  ? 0.42 + 0.8 * q.h ** 2
                  : 0.07 + 0.42 * own(i) ** 3) * fadeAt(0, 0.12, age)
            : 0
        m.scale.set(r * shape[0], r * shape[1], r * shape[2])
        m.updateMatrix()
        fragments.setMatrixAt(i, m.matrix)
      }
      fragments.instanceMatrix.needsUpdate = true
    }
  }
  return Object.assign(update, { rubble })
}
