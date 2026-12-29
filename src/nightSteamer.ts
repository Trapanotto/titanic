import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A fictional silhouette, scaled for the short horizon of the playable scene.
export function distantSteamer() {
  const parts: T.BufferGeometry[] = []
  function box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, tilt = 0) {
    const geo = new T.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z)
    const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    const c = new T.Color(tint)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b)
    parts.push(geo.setAttribute('color', colors))
  }
  const hull = 0x122136,
    house = 0x223247,
    lamp = 0xffdf97
  box(0, 0.32, 0, 16, 0.9, 1.8, hull)
  box(-7.99, 0.6, 0, 0.45, 0.94, 1.7, hull, 0.32)
  box(7.98, 0.5, 0, 0.54, 0.84, 1.7, hull, -0.39)
  box(-0.6, 1, 0, 9.6, 0.68, 1.56, house)
  box(-1, 1.5, 0, 5.6, 0.46, 1.3, house)
  box(-3.6, 1.88, 0, 1.1, 0.36, 1.5, hull)
  box(0.25, 2.36, 0, 0.83, 1.54, 0.85, 0x302d32, -0.13)
  box(0.36, 3.05, 0, 0.88, 0.42, 0.9, hull, -0.13)
  for (const x of [-5.9, 5.4]) {
    box(x, 2.4, 0, 0.085, 3.48, 0.085, hull)
    box(x, 3.33, 0, 1.1, 0.08, 0.08, hull)
    box(x, 4.12, 0, 0.19, 0.17, 0.18, 0xfff7df)
    for (const side of [-1, 1]) box(x + side * 0.84, 2.22, 0, 0.04, 3.38, 0.04, hull, side * 0.52)
  }
  for (let i = 0; i < 21; i++)
    if (i % 6 !== 0) box(-5 + i * 0.42, 1.02, 0.8, 0.13, 0.12, 0.06, i % 4 ? 0xb18c64 : lamp)
  for (let i = 0; i < 9; i++) box(-3.34 + i * 0.55, 1.52, 0.66, 0.21, 0.13, 0.05, lamp)
  box(-7.85, 1.11, 0, 0.2, 0.18, 0.2, 0xff6650)
  const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshBasicMaterial({ vertexColors: true, fog: false }))
  mesh.position.set(-145, 0, -200)
  mesh.rotation.y = 0.66
  return mesh
}
