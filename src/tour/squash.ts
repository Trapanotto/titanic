/** A game of squash racquets for whoever comes to watch. The ball follows real flights, see rally.ts. */
import * as T from 'three'
import { COURT } from '../annex/rooms/squash.ts'
import type { Ctx } from '../core/world.ts'
import type { Person } from '../world/people.ts'
import { racquet } from '../world/people-pose.ts'
import { aim, ballAt, clearSpot, type Flight, type Spot, type Stroke } from './rally.ts'

const L = (COURT.x1 - COURT.x0) / 2, W = COURT.z1, MID = (COURT.x0 + COURT.x1) / 2, SWING = 0.22

export class Squash {
  private ctx: Ctx
  private o: readonly [number, number, number]
  private men: { p: Person; bat: T.Group; swing: number; at: Spot }[]
  private ball: T.Object3D | undefined
  private flight: Flight | null = null
  private next: Stroke | undefined
  private t = 0
  private who = 0
  private left = 0
  private wait = 1
  private heard = 0
  private mats = [new T.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.5 }), new T.MeshBasicMaterial({ color: 0xe8dfc8, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })]
  private geo = [new T.TorusGeometry(0.1, 0.008, 5, 20).translate(0, 0.5, 0), new T.CylinderGeometry(0.01, 0.013, 0.4, 6).translate(0, 0.2, 0), new T.CircleGeometry(0.096, 18).translate(0, 0.5, 0)]

  constructor(ctx: Ctx) {
    this.ctx = ctx
    const z = ctx.world.zones.get('squash')!
    this.o = ctx.world.annex!.origin
    this.ball = z.builder.parts.ball
    // Front wall of the flights is -z and the forehand lies to +x; here the front wall is towards the bow.
    this.men = [{ x: -1.1, z: 0.6 }, { x: 1.1, z: 0.9 }].map((at, i) => {
      const [x, zz] = this.place(at), p = ctx.people.add({ kind: 'steward', x, y: this.o[1], z: zz, yaw: 0, pose: 'stand', seed: 61 + i * 7, dress: 'evening' }), bat = new T.Group()
      bat.add(new T.Mesh(this.geo[0], this.mats[0]), new T.Mesh(this.geo[1], this.mats[0]), new T.Mesh(this.geo[2], this.mats[1]))
      z.group.add(bat); p.swing(-1)
      return { p, bat, swing: -1, at }
    })
  }
  private place(s: Spot): [number, number] { return [this.o[0] + MID - s.z, this.o[2] + s.x] }
  private strike() {
    const me = this.men[this.who], other = this.men[1 - this.who], s = this.next, from = s ? [s.x, s.y, s.z] : [me.at.x + 0.7, 0.9, me.at.z - 0.16]
    const r = aim(from, me.at, other.at, W, L, Math.random, this.left-- <= 0) ?? aim(from, me.at, other.at, W, L, Math.random, true)!
    this.flight = r.flight; this.next = r.next; this.t = 0; this.heard = 0
    this.ctx.sound.play('ball', { ...this.where(from), volume: 0.5 })
    if (r.next) {
      this.send(other, r.next.stand, Math.max(0.35, r.next.t - 0.25))
      const free = clearSpot(me.at, other.at, r.next.stand)
      setTimeout(() => this.flight === r.flight && this.send(me, free, 1), 260)
      this.who = 1 - this.who
    } else { this.wait = 3.2; this.who = 1 - this.who }
  }
  private where(b: number[]) { const [x, z] = this.place({ x: b[0], z: b[2] }); return { x, y: this.o[1] + b[1], z } }
  private send(m: (typeof this.men)[number], to: Spot, time: number) {
    const d = Math.hypot(to.x - m.at.x, to.z - m.at.z); m.at = to
    if (d > 0.12) void m.p.goTo([this.place(to)], Math.min(4.2, Math.max(1.3, d / time)))
  }
  update(dt: number) {
    if (!this.flight) { if ((this.wait -= dt) <= 0) { this.left = 4 + Math.floor(Math.random() * 7); this.next = undefined; this.strike() } }
    else {
      this.t += dt
      const k = this.flight.knocks
      while (this.heard < k.length && k[this.heard].t <= this.t) { const n = k[this.heard++]; if (n.force > 0.8) this.ctx.sound.play('ball', { ...this.where(ballAt(this.flight, n.t)), volume: Math.min(0.5, n.force * 0.04) }) }
      if (this.ball) { const b = ballAt(this.flight, this.t); this.ball.position.copy(this.where(b) as T.Vector3) }
      if (this.next) {
        if (this.t > this.next.t - SWING && this.men[this.who].swing < 0) this.men[this.who].swing = 0
        if (this.t >= this.next.t) this.strike()
      } else if (this.t > 3.5) this.flight = null
    }
    for (const m of this.men) {
      if (m.swing >= 0 && (m.swing += dt / (SWING * 2)) > 1) m.swing = -1
      m.p.swing(m.swing)
      if (m.p.pose !== 'walk') m.p.yaw += -Math.atan2(Math.sin(m.p.yaw), Math.cos(m.p.yaw)) * Math.min(1, dt * 10)
      const [f, u, s] = racquet(m.swing), c = Math.cos(m.p.yaw), n = Math.sin(m.p.yaw), out = 0.2 + s
      m.bat.position.set(m.p.pos.x + c * f - n * out, m.p.pos.y + 1.44 + u, m.p.pos.z + n * f + c * out)
      // Head up while waiting, level with the arm in the stroke.
      const k = m.swing < 0 ? 0 : 1
      m.bat.rotation.set(0, -m.p.yaw, 0, 'YXZ'); m.bat.rotation.x = k ? 1.35 : 0.5; m.bat.rotation.z = k ? -(1 - 2 * m.swing) * -0.9 : -0.35
    }
  }
  stop() { for (const m of this.men) { m.p.remove(); m.bat.removeFromParent() } for (const g of this.geo) g.dispose(); for (const m of this.mats) m.dispose(); this.flight = null }
}
