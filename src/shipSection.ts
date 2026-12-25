// Longitudinal metres in the tour. The hull model has a vertical stem.
// Take the bow as the forward datum and preserve the published compartment
// lengths rather than stretching the section out to the stern overhang.
export const bow = 134.53
const names = 'ABCDEFGHJKLMNOP'
const lengthFeet = [46, 45, 51, 51, 54, 57, 57, 57, 60, 36, 69, 57, 63, 54, 57, 36]
export const divisions = lengthFeet.map((feet, i) => {
  const forward = bow - lengthFeet.slice(0, i).reduce((sum, n) => sum + n, 0) * 0.3048
  const aft = forward - feet * 0.3048
  return {
    from: names[i - 1] ?? 'Bug',
    to: names[i] ?? 'Hecklot',
    forward,
    aft,
    centre: (forward + aft) / 2,
    feet,
  }
})

// Boiler rooms 1–6 run from J–K forward to D–E. The engine room is K–L.
export const boilerDivisions = divisions.slice(4, 10).reverse()
export const engineDivision = divisions[10]
export const stairTrunks = [-53, 30]
export const trunkHalfLength = 5
export const forwardLanding = stairTrunks[1] + trunkHalfLength
export const stairDoor = forwardLanding + 1.5
export const squashDoor = forwardLanding + 13.5
export const mailDoor = 57.5
// The four funnel axes above the centreline, measured on the rigging plan. On the
// boat deck the captain's inner rooms take the place of the first casing: the
// real ones lay beside it in a wider house.
export const funnelAxes = [58.4, 23, -12.6, -48.1]
export const overCasing = (x: number, width: number, deck = 1) =>
  funnelAxes.slice(deck ? 0 : 1).some((centre) => centre >= x - width / 2 && centre < x + width / 2)
