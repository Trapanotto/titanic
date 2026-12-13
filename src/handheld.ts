// The optical centre moves with the walker. The navigation heading and
// collision capsule stay level, including at a threshold or on the stairs.
export class Handheld {
  phase = 0
  weight = 0
  bank = 0
  height = 0
  pitch = 0
  roll = 0
  yaw = 0
  reset() {
    this.phase = this.weight = this.bank = this.height = this.pitch = this.roll = this.yaw = 0
  }
  update(dt: number, time: number, distance: number, strafe: number, crawl: number, power: number) {
    const speed = dt > 0 ? distance / dt : 0
    const run = Math.max(0, Math.min(1, (speed - 2.51) / 2.67))
    const stride = 1.84 + 0.93 * run - 0.69 * crawl
    this.phase = (this.phase + (distance * Math.PI * 2) / stride) % (2 * Math.PI)
    const w = Math.min(1, speed / 1.5) * (1 + 0.42 * run) * (1 - 0.41 * crawl)
    this.weight += (w - this.weight) * (1 - Math.exp(-dt * 10))
    this.bank += (w * strafe - this.bank) * (1 - Math.exp(-dt * 7))
    const p = this.phase,
      a = power * this.weight
    const breath = Math.sin(time * 1.72)
    this.height = power * 0.004 * breath - a * (0.023 * Math.cos(2 * p) + 0.003 * Math.cos(4 * p))
    this.pitch = power * 0.0016 * breath + a * 0.0048 * Math.sin(2 * p - 0.63)
    this.yaw = a * 0.004 * Math.cos(p + 0.31)
    this.roll = a * 0.009 * Math.sin(p) - power * 0.014 * this.bank
  }
}
