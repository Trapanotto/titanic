// How many pixels a picture gets. Under load the number may sink, but never so
// far that the picture turns soft: a monitor keeps one pixel for each of its
// own, a phone one and a half.
const floor = (phone: boolean) => (phone ? 1.5 : 1)
// The steps from Mittel to Ultra differ in how far they follow a dense screen.
export const pixelRatio = (screen: number, high: boolean, phone: boolean, tier = 2) =>
  Math.min(screen, high ? (tier > 2 ? 2.5 : phone || tier > 1 ? 1.65 : 1.25) : phone ? 2 : 1.5)
// Whether another picture is due when the visitor has limited their number.
export class Pace {
  private due = 0
  ready(now: number, rate: number) {
    if (!rate) return true
    // Screens present on their own beat. A little early counts as on time.
    if (now < this.due - 2.5) return false
    this.due = Math.max(this.due + 1000 / rate, now - 500 / rate)
    return true
  }
}
// The part of the width and height that remains under load. The full picture
// first gives up effects, and its history makes up for what is missing.
export const sharpShare = (ratio: number, level: number, high: boolean, phone: boolean) =>
  Math.min(1, Math.max(floor(phone) / ratio, (high ? [1, 1, 0.75] : [1, 0.85, 0.7])[level]))
