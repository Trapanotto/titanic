/**
 * Shared ship plan. Metres, ship-local coordinates.
 *   +x bow · -x stern · +y up (0 = waterline) · +z starboard · -z port
 */
export const LENGTH = 269
export const BOW = 134
export const STERN = -135
export const BEAM = 28.2
export const KEEL = -10.5

/** Floor heights of the decks. */
export const DECK = { boat: 18.4, a: 15.2, b: 12.4, c: 9.8, d: 7.2, e: 4.6, tank: -9 } as const

/** Superstructure extents along x (boat deck, A deck promenade). */
export const BOAT = { x0: -66, x1: 71, half: 14 } as const
export const PROM = { x0: -80, x1: 71, inner: 9.4 } as const
/** Deckhouse on the boat deck: officers' house / stairs / gym row. */
export const HOUSE = { half: 7.2 } as const
export const FUNNELS = [49, 25.5, 1, -23.5] as const
export const FUNNEL = { rx: 3.7, rz: 2.9, top: 37.5, rake: 0.16 } as const
export const FOREMAST = 86
export const MAINMAST = -72

/** Interior rooms: [x0, x1, y0, y1, z0, z1]. Walls stand on these planes. */
export type Rect6 = readonly [number, number, number, number, number, number]
export const ROOM = {
  /** Grand staircase, boat deck and A deck levels in one volume; dome above. */
  stair: [30, 43, DECK.a, DECK.boat + 3.1, -7.2, 7.2] as Rect6,
  /** Lounge on A deck, aft of the second funnel casing. */
  lounge: [3.6, 21.2, DECK.a, DECK.boat + 1.5, -9.2, 9.2] as Rect6,
  /** Port-side passage on A deck joining staircase and lounge. */
  passage: [21.2, 30, DECK.a, DECK.a + 2.8, -7.2, -4.9] as Rect6,
  /** Wheelhouse with the open bridge in front of it. */
  bridge: [60.5, 66.5, DECK.boat, DECK.boat + 2.9, -6, 6] as Rect6,
  /** Marconi room in the officers' house, entered from the port boat deck. */
  radio: [43.6, 48, DECK.boat, DECK.boat + 2.7, -7.2, -3.3] as Rect6,
  /** First-class dining saloon on D deck. */
  dining: [-21, 13, DECK.d, DECK.d + 3.4, -13, 13] as Rect6,
  /** Boiler room 6. */
  boiler: [48, 66, DECK.tank, DECK.tank + 10, -11.5, 11.5] as Rect6,
} as const

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** Height of the top strake (weather deck edge) with gentle sheer fore and aft. */
export function sheer(x: number) {
  const f = clamp01((x - 60) / 74), a = clamp01((-60 - x) / 75)
  return 2.1 * f * f + 1.1 * a * a
}

/** Half beam of the hull at station x and height y. Shared by hull, decks, rails and water. */
export function halfBeam(x: number, y = 10) {
  const up = clamp01((y - KEEL) / (12.4 - KEEL))
  // Stem: nearly vertical, fine entry that flares towards the forecastle.
  const bowLen = 74 - 26 * up
  const f = clamp01((BOW - 0.4 * (1 - up) - x) / bowLen)
  const fore = Math.pow(Math.sin((f * Math.PI) / 2), 0.98 - 0.2 * up)
  // Counter stern: full above the water, fine below it.
  const sternEnd = STERN + 11 * clamp01((2.5 - y) / 5)
  const a = clamp01((x - sternEnd) / (62 - 30 * up))
  const aft = Math.pow(Math.sin((a * Math.PI) / 2), 0.62 + 0.5 * (1 - up))
  // Bilge radius near the keel.
  const b = clamp01((y - KEEL) / 3.2)
  const bilge = 0.82 + 0.18 * Math.sqrt(1 - (1 - b) * (1 - b))
  return (BEAM / 2) * Math.min(fore, aft) * bilge
}
