import { Craft, brass, dark, half, sides } from './craft.ts'
import { props } from './clutterProps.ts'
import { form } from './wirelessWorkshop.ts'
import { extinguisher } from './wallThings.ts'

// The partition beside the operator's desk: messages waiting to go out, the
// ones that went, the procès-verbal and what two men hang up when they come on
// watch. Local x runs aft from the doorway, z into the room.
export function wirelessWall(k: Craft, x: number) {
  const a = new Craft()
  // A strip of cork with the traffic of the day under pins and clips.
  a.box('1', 0.62, 1.63, 0.011, 0.86, 0.5, 0.022)
  a.box(0x9b7448, 0.62, 1.63, 0.0235, 0.8, 0.44, 0.004)
  const sheet = form('MARCONIGRAM', 'MARCONI INTERNATIONAL MARINE COMMUNICATION CO., LTD.'),
    list = form('SHIPS IN RANGE', 'NORTH ATLANTIC  ·  APRIL 1912', true)
  for (const [u, v, turn, m, w] of [
    [0.33, 1.67, 0.05, sheet, 0.15],
    [0.46, 1.6, -0.08, sheet, 0.15],
    [0.66, 1.64, 0.015, list, 0.19],
    [0.86, 1.69, -0.04, sheet, 0.14],
    [0.9, 1.57, 0.1, sheet, 0.13],
  ] as const) {
    a.box(m, u, v, 0.028 + u * 0.004, w, w * 1.33, 0.0015, 0, 0, turn)
    a.ball(brass, u, v + w * 0.6, 0.034 + u * 0.004, 0.006)
  }
  // Sent messages on spikes, on a small shelf.
  a.box('1', 0.66, 1.2, 0.08, 0.72, 0.022, 0.16)
  for (const s of sides) a.box('1', 0.66 + s * 0.27, 1.14, 0.045, 0.022, 0.1, 0.085)
  for (const [u, n] of [
    [0.42, 9],
    [0.62, 4],
  ]) {
    a.tube(dark, u, 1.217, 0.085, 0.038, 0.012, 1, 20)
    a.rod(brass, [u, 1.22, 0.085], [u, 1.36, 0.085], 0.0022, 6)
    for (let i = 0; i < n; i++)
      a.box(
        i % 3 ? 0xd3c8ad : 0xc3b48e,
        u,
        1.226 + i * 0.006,
        0.085,
        0.1,
        0.0016,
        0.07,
        0.5 * Math.sin(i * 5.3),
      )
  }
  a.merge(props.clock(), 0.9, 1.211, 0.08, 0.1)
  // Hooks with a cap and a jacket.
  a.box('1', 0.18, 2.0, 0.012, 0.3, 0.07, 0.024)
  for (const u of [0.1, 0.26]) {
    a.rod(brass, [u, 2.0, 0.02], [u, 1.99, 0.085], 0.006, 8)
    a.rod(brass, [u, 1.99, 0.085], [u, 2.025, 0.1], 0.006, 8)
  }
  // The cable to the aerial switch comes down here in cleats.
  a.rod(dark, [1.2, 2.3, 0.014], [1.2, 1.1, 0.014], 0.008, 8)
  for (const v of [1.2, 1.55, 1.9, 2.2]) a.box('1', 1.2, v, 0.012, 0.05, 0.03, 0.024)
  extinguisher(a, 0.18, 1.32, 0)
  k.merge(a, x, 0, 0, half)
}
