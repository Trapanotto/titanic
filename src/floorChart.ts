import { Group } from 'three'
import { Craft, release } from './craft.ts'
import { decks, place, places, outdoor } from './catalog.ts'
import { code, layouts, hallDeck, hallId, hallTitle, boilerRooms, type Room } from './manifest.ts'
import { crossing, floorPlan, localRoom } from './passages.ts'
import { fit } from './fitout.ts'
import { suiteInterior } from './suite.ts'
import { cInterior } from './cSuite.ts'
import { weatherDeck } from './hull.ts'
import { interior } from './rooms.ts'
import { crossWell, tierLabel } from './landings.ts'
import { Navigator, markHere, type Mark, type Position } from './navigator.ts'
import type { Floor } from './walk.ts'
import { tourStops } from './tourStops.ts'

export type Sheet = { compartment?: Room; id: string; tier: number; deck: number; title: string }
function sheets() {
  const options: Sheet[] = []
  const add = (id: string, tier: number, deck: number, name: string, compartment?: Room) =>
    options.push({ id, tier, deck, compartment, title: decks[deck] + ' · ' + name })
  for (let deck = 0; deck < decks.length; deck++) {
    add(hallId(deck), 0, deck, hallTitle(deck) + ' und Räume')
    if (deck <= 6) {
      add('stairs', deck - 1, deck, 'Freitreppe')
      if (deck >= 1 && deck <= 5) add('stairs', deck + 10, deck, 'Zwischenabsatz')
    }
    for (const { id, title } of places.filter(
      (p) => p.deck === deck && !['stairs', 'suite', 'road'].includes(p.id),
    )) {
      for (const compartment of id === 'boilers' ? boilerRooms : [undefined]) {
        const roomName = compartment?.title ?? title
        add(id, 0, deck, roomName, compartment)
        if (id === 'fore') add(id, 1, deck, 'Ausguck im Fockmast')
        if (id === 'engine' || id === 'boilers')
          for (const s of [-1, 1])
            for (let i = 1; i <= (id === 'engine' ? 4 : 2); i++)
              add(
                id,
                s * i,
                deck,
                roomName + ' · Steg ' + i + ' ' + (s < 0 ? 'links' : 'rechts'),
                compartment,
              )
      }
    }
  }
  return options
}
export const charts = sheets()
const cache = new Map<string, Floor>()
// The map uses the actual collision builders, including cabins whose
// furniture hasn't been streamed into the walking scene yet.
export function chartFloor(sheet: Sheet) {
  const { id, tier, deck } = sheet
  const prefix = (sheet.compartment?.key ?? id) + '/'
  const key = prefix + tier
  const known = cache.get(key)
  if (known) return known
  if (hallDeck(id) >= 0) {
    const f = floorPlan(deck)
    if (deck === 2 || deck === 3)
      for (const side of [-1, 1])
        (deck === 2 ? suiteInterior : cInterior)(new Craft(), side, new Set(), new Set(), f)
    for (const c of layouts[deck])
      if (c.kind && !c.target && !c.area)
        fit(c, new Craft(), true, (x, z, w, h) => f.add(c.x - x * c.dir, c.z - z * c.dir, w, h))
    cache.set(key, f)
  } else if (outdoor.has(id)) {
    const f = weatherDeck(id)
    cache.set(prefix + 0, f)
    // The crow's nest at the head of its ladder.
    for (const l of f.ladders) cache.set(prefix + l.destination.tier, l.destination)
  } else {
    const temp = new Group()
    try {
      const f = interior(temp, place(id), [], sheet.compartment)
      const add = (floor: Floor) => {
        const k = prefix + floor.tier
        if (cache.has(k)) return
        cache.set(k, floor)
        for (const l of floor.ladders) add(l.destination)
      }
      if (f.well) f.well.forEach(add)
      else add(f)
    } finally {
      release(temp)
    }
  }
  return cache.get(key)!
}

export function chartRoute(sheet: Sheet, target: Position, origin?: Position) {
  const { id, tier } = sheet
  const f = chartFloor(sheet)
  const d = hallDeck(id)
  const position = { ...target, yaw: 0, pitch: 0 }
  if (
    !f.clear(target.x, target.z) ||
    (f.well && crossWell(f, target) !== f) ||
    (d >= 0 && crossing(target.x, target.z, d) !== d)
  )
    return
  const room = d >= 0 ? localRoom(d, position) : undefined
  const m = markHere(id, position, room, tier, sheet.compartment)
  if (!m) return
  m.precise = true
  const named = tourStops
    .filter(
      (q) =>
        q.id === id &&
        (!sheet.compartment || sheet.compartment === q.goal) &&
        !sheet.tier &&
        Math.hypot(q.x - target.x, q.z - target.z) < (id === 'pool' ? 0.46 : 1.21),
    )
    .sort(
      (a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z),
    )[0]
  if (named) m.label = named.name
  if (id === 'stairs') m.label = 'Freitreppe · ' + tierLabel(tier)
  if (tier && id !== 'stairs') m.label = sheet.title
  const nav = new Navigator(m.goal, m)
  const p = origin && f.clear(origin.x, origin.z) ? { ...origin } : { ...f.spawn }
  const line: Position[] = [{ ...p }]
  let distance = 0
  for (let n = 0; n < 1600; n++) {
    if (
      nav.reached(
        id,
        d < 0 ? undefined : localRoom(d, { ...p, yaw: 0, pitch: 0 }),
        p,
        tier,
        sheet.compartment,
      )
    )
      return { m, line, distance }
    const guide = nav.next(id, f, p, sheet.compartment)
    if (!guide) return
    const dx = guide.toward.x - p.x,
      dz = guide.toward.z - p.z
    const a = Math.min(1, 0.22 / Math.max(0.001, Math.hypot(dx, dz)))
    const beforeX = p.x,
      beforeZ = p.z
    f.move(p, dx * a, dz * a)
    if ((d >= 0 && crossing(p.x, p.z, d) !== d) || (f.well && crossWell(f, p) !== f)) return
    const delta = Math.hypot(beforeX - p.x, beforeZ - p.z)
    if (delta < 0.00001) return
    distance += delta
    line.push({ ...p })
  }
}

type Origin = { compartment?: Room; id: string; floor: Floor; view: { x: number; z: number; yaw: number } }
export function mountFloorChart(host: HTMLElement, s: Origin, choose: (point: Mark, save: boolean) => void) {
  const sel = host.querySelector('select')!
  const canvas = host.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  const status = host.querySelector('output')!
  const confirm = host.querySelector<HTMLButtonElement>('[data-follow]')!
  const save = host.querySelector<HTMLButtonElement>('[data-remember]')!
  for (const [i, q] of charts.entries()) {
    const option = new Option(q.title, String(i))
    option.selected = q.id === s.id && q.tier === s.floor.tier && q.compartment?.key === s.compartment?.key
    sel.add(option)
  }
  let sheet: Sheet, f: Floor, point: ReturnType<typeof chartRoute>, here: boolean
  let cx = 0,
    cz = 0,
    scale = 1,
    zoom = 1
  const w = canvas.width,
    h = canvas.height
  const project = (x: number, z: number) => [(x - cx) * scale + w / 2, (z - cz) * scale + h / 2] as const
  const at = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect()
    return {
      x: cx + (((e.clientX - r.left) / r.width - 0.5) * w) / scale,
      z: cz + (((e.clientY - r.top) / r.height - 0.5) * h) / scale,
    }
  }
  function draw() {
    const [l, r, b, t] = f.region
    scale = zoom * Math.min((w - 88) / (r - l), (h - 70) / (t - b))
    ctx.fillStyle = '#09192b'
    ctx.fillRect(0, 0, w, h)
    const rect = (left: number, right: number, bottom: number, top: number) =>
      ctx.rect(...project(left, bottom), (right - left) * scale, (top - bottom) * scale)
    ctx.save()
    ctx.beginPath()
    rect(l, r, b, t)
    ctx.fillStyle = '#305166'
    ctx.fill()
    ctx.strokeStyle = '#a9b7b9'
    ctx.lineWidth = 2.2
    ctx.stroke()
    ctx.clip()
    ctx.beginPath()
    const spacing = scale < 22 ? 5 : 1
    for (let x = Math.ceil(l / spacing) * spacing; x < r; x += spacing) {
      ctx.moveTo(...project(x, b))
      ctx.lineTo(...project(x, t))
    }
    for (let z = Math.ceil(b / spacing) * spacing; z < t; z += spacing) {
      ctx.moveTo(...project(l, z))
      ctx.lineTo(...project(r, z))
    }
    ctx.strokeStyle = '#adc7d42b'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.beginPath()
    for (const box of f.blocks) rect(...box)
    ctx.fillStyle = '#142639'
    ctx.fill()
    ctx.strokeStyle = '#879da7'
    ctx.lineWidth = 1.33
    ctx.stroke()
    ctx.fillStyle = '#d1dee5'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '500 21px Manrope, sans-serif'
    const d = hallDeck(sheet.id)
    if (d >= 0)
      for (const c of layouts[d])
        if (c.kind && c.w * scale > 57) {
          ctx.fillText(
            c.number ? code(c) : c.target ? '↗' : '',
            ...project(c.x, c.z + c.dir * (c.target ? -0.5 : 1.05)),
          )
        }
    if (sheet.id === 'pool') {
      ctx.fillStyle = '#367e94'
      ctx.fillRect(...project(-2.1336, -4.572), 4.2672 * scale, 9.144 * scale)
    }
    if (scale > 30)
      for (const q of tourStops)
        if (q.id === sheet.id && !sheet.tier && (!sheet.compartment || q.goal === sheet.compartment)) {
          ctx.fillStyle = '#ffe4af'
          ctx.fillText(
            q.name
              .replace('Feuerstand ', '')
              .replace('Umkleide ', '')
              .replace('Wasch- und Massageraum', 'Massage'),
            ...project(q.x, q.z),
            scale * (sheet.id === 'pool' ? 1.19 : 3.1),
          )
        }
    ctx.restore()
    function dot(p: Position, color: string, radius: number) {
      ctx.beginPath()
      ctx.arc(...project(p.x, p.z), radius, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = '#fff7e8'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    if (point) {
      if (here) {
        ctx.beginPath()
        for (const p of point.line) ctx.lineTo(...project(p.x, p.z))
        ctx.lineTo(...project(point.m.x, point.m.z))
        ctx.lineWidth = 5
        ctx.strokeStyle = '#ffce78'
        ctx.stroke()
      }
      dot(point.m, '#dda338', 12)
    }
    if (here) {
      ctx.save()
      ctx.translate(...project(s.view.x, s.view.z))
      ctx.rotate(-s.view.yaw)
      ctx.fillStyle = '#a7f2ed93'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-23, -40)
      ctx.lineTo(23, -40)
      ctx.fill()
      ctx.restore()
      dot(s.view, '#148980', 10)
    }
    const m = [50, 20, 10, 5, 2, 1, 0.5, 0.25].find((n) => scale * n < 190) ?? 0.1
    ctx.fillStyle = '#081527ed'
    ctx.fillRect(17, h - 60, scale * m + 105, 46)
    ctx.fillStyle = '#f5e5bc'
    ctx.fillRect(31, h - 39, scale * m, 3)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '500 21px Manrope, sans-serif'
    ctx.fillText(m.toLocaleString('de') + ' m', scale * m + 71, h - 37)
  }
  const home = () => {
    const [l, r, b, t] = f.region
    zoom = 1
    cx = (l + r) / 2
    cz = (b + t) / 2
    draw()
  }
  const reset = () => {
    sheet = charts[sel.selectedIndex]
    f = chartFloor(sheet)
    here = s.id === sheet.id && s.floor.tier === sheet.tier && sheet.compartment?.key === s.compartment?.key
    point = undefined
    save.disabled = confirm.disabled = true
    status.textContent = 'Freie Fläche im Plan anklicken'
    home()
  }
  const magnify = (amount: number, p?: Position) => {
    const old = zoom
    zoom = Math.min(64, Math.max(1, zoom * amount))
    if (zoom === 1) return home()
    const toward = p ?? point?.m ?? (here ? s.view : { x: cx, z: cz })
    cx += (toward.x - cx) * (1 - old / zoom)
    cz += (toward.z - cz) * (1 - old / zoom)
    draw()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    magnify(e.deltaY < 0 ? 1.33 : 1 / 1.33, at(e))
  }
  host
    .querySelectorAll<HTMLButtonElement>('[data-zoom]')
    .forEach((b) => (b.onclick = () => magnify(Number(b.dataset.zoom))))
  let drag: { a: number; b: number; x: number; z: number } | undefined
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { a: e.clientX, b: e.clientY, x: cx, z: cz }
  }
  canvas.onpointermove = (e) => {
    if (!drag || zoom === 1) return
    const rect = canvas.getBoundingClientRect()
    cx = Math.max(
      f.region[0],
      Math.min(f.region[1], drag.x + ((drag.a - e.clientX) * w) / rect.width / scale),
    )
    cz = Math.max(
      f.region[2],
      Math.min(f.region[3], drag.z + ((drag.b - e.clientY) * h) / rect.height / scale),
    )
    draw()
  }
  canvas.onpointercancel = () => {
    drag = undefined
  }
  canvas.onpointerup = (e) => {
    const click = drag && Math.hypot(e.clientX - drag.a, e.clientY - drag.b) < 5
    drag = undefined
    if (!click) return
    point = chartRoute(sheet, at(e), here ? s.view : undefined)
    status.textContent = point
      ? point.m.label +
        (here
          ? ' · ' +
            Math.ceil(
              point.distance + Math.hypot(point.line.at(-1)!.x - point.m.x, point.line.at(-1)!.z - point.m.z),
            ) +
            ' m'
          : '')
      : 'Hier ist kein freier Weg. Wähle eine andere Stelle.'
    save.disabled = confirm.disabled = !point
    draw()
  }
  save.onclick = () => {
    if (point) choose(point.m, true)
  }
  confirm.onclick = () => {
    if (point) choose(point.m, false)
  }
  sel.onchange = reset
  reset()
}
