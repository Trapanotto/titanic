import * as T from 'three'
import { rng, pi } from './craft.ts'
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
    { start: 43, end: 51.6, x: 86, z: 0, speed: 5 },
    { start: 51.4, end: 53.3, x: 44, z: 14, speed: 15 },
    { start: 55.8, end: 59.1, x: -16, z: 0, speed: 11 },
    { start: 62.4, end: 69.6, x: -54, z: 0, speed: 7 },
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
  const m = new T.Object3D()
  const flare = new T.PointLight(0xffb369, 0, 55)
  scene.add(flare)
  return (t: number, film: boolean) => {
    const event = events.find((e) => t >= e.start && t < e.end)
    spray.visible = film && !!event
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
    const x = t < 20 ? 132 - (t - 12) * 11.4 : t < 51 ? event.x - elapsed * 7.6 : event.x
    for (let i = 0; i < paths.length; i++) {
      const p = paths[i],
        s = i % 2 ? -1 : 1
      const a = (elapsed + p.phase) % 1.72
      const span = t < 20 ? 5 : t < 51 ? 19 : 15
      const y = 0.23 + scale * p.h * a - 4.905 * a * a
      position.setXYZ(
        i,
        x + span * p.x + scale * p.d * a,
        y > 0 ? y * strength : -2,
        event.z ? event.z + 4 * p.v * a : s * (13 + 5 * p.v * a),
      )
    }
    position.needsUpdate = true
  }
}
