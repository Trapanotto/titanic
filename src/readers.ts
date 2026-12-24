import * as T from 'three'
import { onPhone } from './assets.ts'
import { cast } from './cast.ts'
import { group, rng, clamp, type Tick } from './craft.ts'
import { levels } from './catalog.ts'
import { dress } from './tailoring.ts'
import { readingChairs, pulse } from './dailyLife.ts'

// A fictional shipboard issue. The two sides share one print atlas, with
// type, rules, a cut of a four-funnel liner and the programme of the day.
function newsprint() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 768
  const c = canvas.getContext('2d')!
  const rand = rng(1912)
  c.fillStyle = '#e6dcc2'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#423931'
  for (const side of [0, 1]) {
    c.save()
    c.translate(side * 1024, 0)
    c.textAlign = 'center'
    c.font = 'bold 56px Georgia'
    c.fillText(side ? 'Concert & Amusements' : 'The Atlantic Chronicle', 512, 81)
    c.fillRect(31, 95, 962, 5)
    c.fillRect(31, 133, 962, 2)
    c.font = 'bold 19px Georgia'
    c.fillText(
      'OCEAN EDITION                              R. M. S. TITANIC                              APRIL 1912',
      512,
      123,
    )
    const headings = side
      ? ['THE ORCHESTRA', 'A WALTZ', 'IN THE SALOON', 'AFTER TEA', 'THE DECK', 'CHESS']
      : ['FROM LONDON', 'SPORT', 'THE ATLANTIC', 'AT SEA', 'NEW YORK', 'POST & WIRE']
    for (let column = 0; column < 6; column++) {
      const x = 36 + column * 160
      const cover = !side && (column === 2 || column === 3)
      const start = cover ? 335 : 174
      c.font = 'bold 15px Georgia'
      c.fillText(headings[column], x + 74, start)
      c.fillRect(x + 23, start + 6, 101, 1)
      if (column) c.fillRect(x - 6, cover ? 306 : 152, 1, cover ? 421 : 421 + 154)
      for (let row = start + 17; row < 728; row += 10) {
        const end = x + (rand() > 0.9 ? rand() * 126 + 17 : 146)
        for (let i = x; i < end; i += 3) {
          if (rand() < 0.13) continue
          const h = 3 + rand() * 4
          c.fillRect(i, row - h, 1 + rand(), h)
        }
      }
    }
    if (!side) {
      c.beginPath()
      c.moveTo(357, 243)
      c.lineTo(657, 243)
      c.lineTo(644, 276)
      c.lineTo(375, 276)
      c.fill()
      c.fillRect(406, 216, 204, 6)
      c.fillRect(392, 226, 231, 6)
      c.fillRect(382, 235, 240, 5)
      for (let i = 0; i < 4; i++) c.fillRect(428 + 44 * i, 186, 17, 30)
      for (const x of [391, 627]) c.fillRect(x, 158, 3, 87)
      for (let i = 0; i < 3; i++) c.fillRect(350, 280 + i * 6, 319, 2)
    }
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map, roughness: 0.93 })
}

function broadsheet() {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    wind: number[] = []
  for (const back of [0, 1]) {
    for (let i = 0; i <= 8; i++) {
      const v = i / 8
      for (let j = 0; j <= 24; j++) {
        const u = j / 24,
          x = u - 0.5,
          y = (v - 0.28) * 0.303
        const edge = 1 - Math.abs(x * 2)
        const z = edge * (0.036 - 0.014 * Math.sin(edge * Math.PI)) + 0.011 * v * v
        const p = pos.length / 3
        pos.push(x, y, z)
        wind.push(0, 0.005 * v * v * Math.sin(7 * u), 0.015 * v ** 2 * Math.sin(9 * u + v))
        uv.push(back ? 1 - u / 2 : u / 2, v)
        if (!i || !j) continue
        if (back) indices.push(p - 26, p - 1, p, p - 26, p, p - 25)
        else indices.push(p - 26, p, p - 1, p - 26, p - 25, p)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.morphTargetsRelative = true
  g.morphAttributes.position = [new T.Float32BufferAttribute(wind, 3)]
  return g
}

let issue: T.Mesh | undefined

export function deckReaders(board: T.Group, ticks: Tick[], eye: T.Vector3) {
  issue ??= new T.Mesh(broadsheet(), newsprint())
  for (const { x, side, boat, identity } of readingChairs) {
    const g = group(board, x, levels[boat ? 0 : 1], side * (boat ? 8.5 : 10.18))
    g.rotation.y = side < 0 ? Math.PI : 0
    g.userData.role = 'guest'
    g.userData.identity = identity
    g.userData.reader = true
    const full = group(g),
      far = group(g)
    const detailed = dress(full, cast[identity].coat, false, identity)
    const reduced = dress(far, cast[identity].coat, true, identity)
    const paper = issue.clone()
    paper.name = 'The Atlantic Chronicle'
    paper.castShadow = paper.receiveShadow = true
    const grip = new T.Vector3()
    for (const { base, joints } of [detailed, reduced]) {
      base.position.set(0, 0.574, -0.225)
      for (const { s, leg, knee, ankle } of joints) {
        leg.position.set(s * 0.092, 0.56, -0.225)
        leg.rotation.x = -1.59
        knee.rotation.x = 0.23
        ankle.rotation.x = 0.42
      }
    }
    let attention = 0,
      contact = 0,
      turn = 0,
      nod = 0
    g.userData.watch = (dx: number, dy: number, dz: number, dt: number) => {
      const yaw = Math.atan2(-dx * side, -dz * side)
      const d = Math.hypot(dx, dz)
      const near = d < (contact > 0 ? 2.47 : 2.24) && Math.abs(yaw) < 1.44 && Math.abs(dy - 0.39) < 0.99
      contact = near ? contact + dt : 0
      // A brief greeting, then return to the column if the visitor stays.
      const engage = near && contact % 10.7 < 4.24
      const k = 1 - Math.exp(-dt * 4.3)
      attention += (Number(engage) - attention) * k
      turn += ((engage ? clamp(yaw, -0.98, 0.98) : 0) - turn) * k
      nod += ((engage ? clamp(Math.atan2(dy - 0.39, d), -0.45, 0.38) : 0) - nod) * k
    }
    const update: Tick = (t, dt) => {
      const distant =
        g.position.distanceToSquared(eye) > ((far.visible ? 18 : 21) * (onPhone() ? 0.5 : 1)) ** 2
      far.visible = distant
      full.visible = !distant
      const { base, head, joints, blink } = distant ? reduced : detailed
      if (paper.parent !== base) base.add(paper)
      const time = t + (boat ? 1.2 : 10.7)
      const rest = pulse(time % 21.1, 11.86, 19.6, 1.42)
      const pause = rest + (1 - rest) * attention
      const settle = pulse(time % 21.1, 6.3, 7.4, 0.46) * (1 - pause)
      const scan = Math.sin(time * 0.75)
      const breathe = Math.sin(time * 1.47)
      const read = 1 - pause
      // The chair leans back by more than half a radian, and so does its reader.
      base.rotation.x = -0.5 - pause * 0.096 + 0.009 * breathe
      head.rotation.y = turn + scan * (0.082 * read + rest * 0.52 * (1 - attention))
      const greet = pulse(contact, 0.39, 1.18, 0.36)
      head.rotation.x = -base.rotation.x - 0.12 + 0.245 * read + nod + 0.023 * breathe + 0.113 * greet
      head.rotation.z = 0.049 * settle - 0.037 * pause
      blink(
        time,
        read * (((time * 1.2) % 1) - 0.5) + turn * 0.3,
        -0.37 * read,
        0.34 + 0.5 * attention,
        dt,
        0,
        greet,
      )
      for (const { arm, elbow, wrist, s } of joints) {
        arm.rotation.set(-0.3 + 0.113 * pause, 0, 0.093 * s)
        elbow.rotation.set(
          -1.24 + 0.33 * pause - 0.075 * settle + 0.016 * breathe,
          -s * (0.054 + 0.03 * pause - 0.01 * settle),
          0,
          'YXZ',
        )
        wrist.rotation.set(-0.14, -0.176 * s, -0.15 * s)
        if (wrist.morphTargetInfluences) wrist.morphTargetInfluences[0] = 0.73
        if (s < 0) continue
        // Mirror the thumb contact in the torso frame. Only the joints
        // in this chain move, so no scene traversal or IK pass is needed.
        grip.set(-0.023, -0.097, 0.033)
        for (const joint of [wrist, elbow, arm]) grip.applyQuaternion(joint.quaternion).add(joint.position)
        paper.position.set(0, grip.y, grip.z)
        paper.scale.x = 2 * grip.x
      }
      paper.rotation.x = -base.rotation.x + 0.53 + 0.42 * pause + 0.045 * settle
      paper.morphTargetInfluences![0] = Math.sin(time * 5.81) * 0.47 + 0.32 * Math.sin(time * 9.43)
    }
    update(0, 0)
    ticks.push(update)
  }
}
