// How many pixels a picture gets. Under load the number may sink, but never so
// far that the picture turns soft. On a phone the pixels are too small to tell:
// one and a half to each unit of the page do. On a monitor every one shows. The
// full picture gives up effects instead, which also helps more, as the processor
// is what most often holds it up. Only the simple picture on a dense screen
// yields a little, and only at the last step.
// The steps from Mittel to Ultra differ in how far they follow a dense screen.
export const pixelRatio = (screen: number, high: boolean, phone: boolean, tier = 2) =>
  Math.min(screen, phone ? (high ? (tier > 2 ? 2.5 : 1.65) : 2) : high ? (tier > 2 ? 2.5 : tier > 1 ? 2 : 1.75) : 2)
// Whether another picture is due when the visitor has limited their number.
export class Pace {
  private due = 0
  private rate = 0
  ready(now: number, rate: number) {
    // A new cap or a missed interval starts a fresh cadence. Catch-up
    // pictures would compete with a room that is still loading.
    if (this.rate !== rate) {
      this.rate = rate
      this.due = now
    }
    if (!rate) return true
    // Screens present on their own beat. A little early counts as on time.
    if (now < this.due - 2.5) return false
    const interval = 1000 / rate
    if (now - this.due >= interval) this.due = now
    this.due += interval
    return true
  }
}
// The part of the width and height that remains under load.
export const sharpShare = (ratio: number, level: number, high: boolean, phone: boolean) =>
  phone
    ? Math.min(1, Math.max(1.5 / ratio, (high ? [1, 1, 0.75] : [1, 0.85, 0.7])[level]))
    : high || level < 2
      ? 1
      : Math.min(1, Math.max(1 / ratio, 0.85))
