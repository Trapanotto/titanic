import { stickInput } from './nightControls.ts'

const neutral = { x: 0, y: 0 }
// Read standard-layout controllers only. A held button must be released
// after resuming or reconnecting before it can trigger a new action.
export class NightPad {
  private index = -1
  private held = 0
  private pressed = 0
  private blocked = false
  used = false
  get activeIndex() {
    return this.index
  }
  get connected() {
    return this.index >= 0
  }
  move = neutral
  look = neutral

  reset() {
    this.used = false
    this.index = -1
    this.held = this.pressed = 0
    this.move = this.look = neutral
  }
  poll() {
    if (this.blocked || !navigator.getGamepads) return
    try {
      this.sample(navigator.getGamepads())
    } catch {
      // Embedded pages may prohibit the Gamepad API.
      this.reset()
      this.blocked = true
    }
  }
  sample(pads: (Gamepad | null)[]) {
    const current = pads[this.index]
    const pad =
      current?.connected && current.mapping === 'standard'
        ? current
        : pads.find((p) => p?.connected && p.mapping === 'standard')
    if (!pad) {
      this.reset()
      return
    }
    const axis = (i: number) => (Number.isFinite(pad.axes[i]) ? pad.axes[i] : 0)
    this.move = stickInput(axis(0), axis(1), 1)
    this.look = stickInput(axis(2), axis(3), 1)
    let mask = 0
    for (let i = 0; i < Math.min(16, pad.buttons.length); i++) if (pad.buttons[i].pressed) mask |= 1 << i
    this.pressed = this.index === pad.index ? mask & ~this.held : 0
    if (this.index !== pad.index) this.used = false
    if (this.pressed || this.move.x || this.move.y || this.look.x || this.look.y) this.used = true
    this.index = pad.index
    this.held = mask
  }
  hit(button: number) {
    return !!(this.pressed & (1 << button))
  }
}
