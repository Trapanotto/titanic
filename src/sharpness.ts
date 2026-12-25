// How many pixels a picture gets. Under load the number may sink, but never so
// far that the picture turns soft: a monitor keeps one pixel for each of its
// own, a phone one and a half.
const floor = (phone: boolean) => (phone ? 1.5 : 1)
export const pixelRatio = (screen: number, high: boolean, phone: boolean) =>
  Math.min(screen, high ? 1.65 : phone ? 2 : 1.5)
// The part of the width and height that remains under load. The full picture
// first gives up effects, and its history makes up for what is missing.
export const sharpShare = (ratio: number, level: number, high: boolean, phone: boolean) =>
  Math.min(1, Math.max(floor(phone) / ratio, (high ? [1, 1, 0.75] : [1, 0.85, 0.7])[level]))
