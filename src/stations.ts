import type { Room } from './manifest.ts'
import { boilerDivisions } from './shipSection.ts'

type Assign = (
  x: number,
  kind: string,
  title: string,
  side?: number,
  target?: string,
  outer?: boolean | 'inner',
) => Room

// Longitudinal positions in the passage model, increasing towards the bow.
// Preserve the order and neighbours before the general sections take cells.
export function reserveStations(deck: number, assign: Assign) {
  if (deck === 3) {
    // Port, at the aft end of the forecastle, next to the forward well.
    assign(96, 'electric', 'Lampenraum', -1)
  }
  if (deck === 4) assign(-8, 'pantry', 'Spülraum', 1)
  if (deck === 8) {
    assign(99, 'cargo', 'Vorpiek', -1)
    // Six forward cargo spaces including the tween decks. Only the forepeak
    // and first hold extend down to lower orlop. The seventh space is aft.
    const holds = [93.6, 88, 82.5, 76.9, 71.3, 65.7, -89]
    // Stagger entrances to keep both longitudinal passages in use.
    holds.forEach((x, i) => assign(x, 'cargo', 'Frachtraum ' + (i + 1), i % 2 ? 1 : -1))
    assign(99, 'cargo', 'Unteres Orlop · Gepäck', 1)
    assign(93.6, 'cargo', 'Unteres Orlop · Ladung', 1)
  }
  if (deck === 9) {
    // Each bunker gets its own station opposite its boiler room entrance.
    // No. 6 is the only port-side entrance in the machinery passage.
    boilerDivisions.forEach(({ centre }, i) => {
      const side = i === 5 ? -1 : 1
      const door = assign(centre, 'gate', 'Kesselraum ' + (i + 1), side, 'boilers', i === 5 ? 'inner' : false)
      assign(door.x, 'coal', 'Bunker ' + (i + 1), -side)
    })
  }
}
