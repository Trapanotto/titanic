import * as T from 'three'
import { rng, pi } from './craft.ts'
import { oceanY } from './waterView.ts'
import { fadeAt } from './sequence.ts'

// Rebuild trajectories analytically at the chosen film time, including reverse seeks.
export function splash(scene: T.Scene) {
  const rand = rng(1912),
    dots = new Float32Array(3100 * 3)
  const g = new T.BufferGeometry(),
    position = new T.BufferAttribute(dots, 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', position)
  const spray = new T.Points(
    g,
    new T.PointsMaterial({ color: 0xbce3ff, size: 0.086, transparent: true, opacity: 0.52, depthWrite: false }),
  )
  spray.frustumCulled = false
  scene.add(spray)
  const events = [
    { start: 12.7, end: 18.4, x: 0, z: 13, speed: 6 },
    { start: 41, end: 51.52, x: 121, z: 0, speed: 5 },
    { start: 51.52, end: 53.72, x: 44, z: -18, speed: 14 },
    { start: 54.37, end: 55.96, x: 22, z: 16, speed: 12 },
    { start: 55.96, end: 60.2, x: -16, z: 0, speed: 10 },
    { start: 60.2, end: 69.67, x: -33, z: 0, speed: 7 },
  ]
  const paths = Array.from({ length: 3100 }, () => ({
    phase: rand(),
    x: rand() * 2 - 1,
    d: rand() * 2 - 1,
    h: 0.22 + rand() * 0.9,
    v: rand() * 2 - 1,
  }))
  const fragments = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ color: 0xbddef3, roughness: 0.47, flatShading: true }),
    130,
  )
  fragments.frustumCulled = false
  scene.add(fragments)
  // Flotsam is deterministic in film time, including the transition from
  // rotational free fall to buoyancy on the same waves as the lifeboats.
  const timber = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.51 }),
    196,
  )
  timber.frustumCulled = false
  timber.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < timber.count; i++)
    timber.setColorAt(i, new T.Color([0x906443, 0xe1c7a5, 0x755038, 0xa37655, 0xe9e2ce][i % 5]))
  scene.add(timber)
  const m = new T.Object3D()
  const flare = new T.PointLight(0xffb369, 0, 55)
  scene.add(flare)
  return (t: number, film: boolean) => {
    const event = events.find((e) => t >= e.start && t < e.end)
    spray.visible = film && !!event
    timber.visible = film && t > 56
    if (timber.visible) {
      for (let i = 0; i < timber.count; i++) {
        const p = paths[i],
          last = i > 141
        const age = t - (last ? 66.4 : 56.02) - p.phase * (last ? 2.12 : 2.58)
        const startH = last ? 0.63 : 2.55 + p.h * 6.175
        const v = last ? 0.4 : 1.26 * p.h
        const impact = (v + Math.sqrt(v * v + 19.62 * startH)) / 9.81
        const drift = Math.max(0, age - impact),
          flight = Math.min(impact, Math.max(0, age))
        const x =
          (last ? -60 : -18) + p.x * (last ? 7 : 4.31) + flight * p.v * 3.41 + Math.sqrt(drift) * p.x * 2.38
        const z = (i % 2 === 0 ? 1 : -1) * (12.8 + 3.97 * p.d + flight * p.h * 4.196 + Math.sqrt(drift) * 2.65)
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
        m.scale.set(scale * (i % 5 === 0 ? 1.332 : 0.689), scale * 0.063, scale * (i % 8 === 0 ? 0.518 : 0.151))
        m.updateMatrix()
        timber.setMatrixAt(i, m.matrix)
      }
      timber.instanceMatrix.needsUpdate = true
    }
    fragments.visible = film && t >= 13.1 && t < 19
    flare.intensity = film ? Math.max(0, 1 - Math.abs(56.2 - t) * 2.5) * 1450 : 0
    flare.position.set(-15, 5, 1)
    if (!film) return
    if (fragments.visible) {
      for (let i = 0; i < fragments.count; i++) {
        const q = paths[i],
          age = t - 13.7 - q.phase * 1.92
        m.position.set(
          109 - q.phase * 21 - 7 * age + q.d * 4,
          12.61 + age * 7.88 * q.h - age * age * 4.9,
          12.4 + q.v * age * 3,
        )
        m.rotation.set(i + age * 2.42, age * pi, age * 2.6)
        const r = age > 0 ? 0.35 * q.h : 0
        m.scale.set(r * 0.61, r, r * 1.18)
        m.updateMatrix()
        fragments.setMatrixAt(i, m.matrix)
      }
      fragments.instanceMatrix.needsUpdate = true
    }
    if (!event) return
    const elapsed = t - event.start,
      scale = event.speed
    const strength = fadeAt(0, 0.34, elapsed) * (1 - fadeAt(event.end - 0.57, event.end, t))
    const x =
      t < 20
        ? 132 - (t - 12) * 11.4
        : t < 51.52
          ? event.x - elapsed * 7.72
          : t > 60.2
            ? Math.max(-61, event.x - elapsed * 4.3)
            : event.x
    for (let i = 0; i < paths.length; i++) {
      const p = paths[i],
        s = i % 2 ? -1 : 1
      const a = (elapsed + p.phase * 2.735) % 2.735
      const span = t < 20 ? 5 : t < 51.52 ? 13 : t < 56 ? 6 : t < 61 ? 8 : 11
      const y = 0.23 + scale * p.h * a - 4.905 * a * a
      position.setXYZ(
        i,
        x + span * p.x + scale * p.d * a,
        y > 0 ? y * strength : -2,
        event.z ? event.z + 4 * p.v * a : s * (13 - 10 * fadeAt(64.5, 68.2, t) + 5 * p.v * a),
      )
    }
    position.needsUpdate = true
  }
}
