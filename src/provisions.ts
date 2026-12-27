import { Navigator, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'

// Fictional breakfast order. Each labelled package can only be taken once.
export const orders = [
  { name: 'Obst', goods: 'Äpfel', target: 12, unit: 'Stück', sizes: [5, 8, 4, 6] },
  { name: 'Milch und Butter', goods: 'Milch', target: 9, unit: 'l', sizes: [2, 6, 3, 5] },
  { name: 'Käse', goods: 'Käse', target: 750, unit: 'g', sizes: [250, 300, 150, 200, 400] },
  { name: 'Mineralwasser', goods: 'Mineralwasser', target: 24, unit: 'Flaschen', sizes: [9, 6, 8, 4, 7, 12] },
].map((order) => ({
  ...order,
  point: tourStops.find((s) => s.id === 'store' && s.name === order.name)!,
}))

export class ProvisionRound extends Navigator {
  readonly index: number
  readonly basket = new Set<number>()
  constructor(index = 0) {
    const { point } = orders[index]
    super(point.goal, { ...point, label: `${index + 1}/${orders.length} · ${point.name}` })
    this.index = index
  }
  get order() {
    return orders[this.index]
  }
  override reached() {
    return false
  }
  station(id: string, p: Position & { yaw: number }) {
    const { point, goods } = this.order
    if (id !== point.id || Math.hypot(p.x - point.x, p.z - point.z) > 0.56) return
    const ready = Math.cos(p.yaw - point.yaw) > 0.75
    const toward = { x: p.x - Math.sin(point.yaw), z: p.z - Math.cos(point.yaw) }
    return { toward, distance: 0, label: ready ? goods + ' packen' : 'Zum Regal drehen', ready }
  }
  toggle(i: number) {
    if (!Number.isInteger(i) || i < 0 || i >= this.order.sizes.length) return
    if (!this.basket.delete(i)) this.basket.add(i)
  }
  get remaining() {
    let left = this.order.target
    for (const i of this.basket) left -= this.order.sizes[i]
    return left
  }
  following() {
    if (this.index + 1 < orders.length) return new ProvisionRound(this.index + 1)
  }
}

export function updateBasket(root: HTMLElement, round: ProvisionRound) {
  const { unit, target } = round.order
  const left = round.remaining
  const deltaUnit = Math.abs(left) === 1 && unit === 'Flaschen' ? 'Flasche' : unit
  root.querySelectorAll<HTMLButtonElement>('[data-pack]').forEach((b, i) => {
    b.setAttribute('aria-pressed', String(round.basket.has(i)))
  })
  root.querySelector('output')!.textContent =
    `${target - left} / ${target} ${unit} · ` +
    (left === 0 ? 'Genau richtig' : left > 0 ? `Noch ${left} ${deltaUnit}` : `${-left} ${deltaUnit} zu viel`)
  root.querySelector<HTMLButtonElement>('[data-load]')!.disabled = left !== 0
}

export function provisionPanel(round: ProvisionRound) {
  const { goods, unit, target, sizes } = round.order
  return `<small>Frühstücksdienst · Orlopdeck</small>
    <h2 id="modalTitle">${goods} packen</h2>
    <div class="order-list">${orders.map((o, i) => `<span ${i === round.index ? 'aria-current="step"' : ''}>${i < round.index ? '✓ ' : ''}${o.goods}</span>`).join('')}</div>
    <p>Die Küche braucht genau <strong>${target} ${unit}</strong>. Wähle die Packungen aus. Erneutes Antippen legt sie zurück.</p>
    <div class="order-shelf">${sizes.map((size, i) => `<button data-pack="${i}">${size} ${unit}</button>`).join('')}</div>
    <output aria-live="polite"></output>
    <button data-load disabled>${round.index === orders.length - 1 ? 'Lieferung abschließen' : 'Auf den Wagen laden'}</button>`
}
