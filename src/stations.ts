import type { Room } from './manifest.ts'
import { boilerDivisions, stairTrunks, trunkHalfLength } from './shipSection.ts'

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
  // Accommodation for female staff is distinct from passenger cabins.
  // The E and F berths already exist in the crew sections.
  if (deck === 1) assign(36.5, 'stewardess', 'Stewardessen der ersten Klasse · A', -1, '', 'inner')
  if (deck === 2) assign(70, 'stewardess', 'Stewardessen der ersten Klasse · B', 1, '', 'inner')
  if (deck === 3) {
    // Port, at the aft end of the forecastle, next to the forward well.
    assign(96, 'electric', 'Lampenraum', -1)
    for (const [i, x] of [58, 2, -41].entries())
      assign(x, 'stewardess', 'Stewardessen der ersten Klasse · C ' + (i + 1), i === 1 ? 1 : -1, '', 'inner')
    const aftLanding = stairTrunks[0] + trunkHalfLength
    assign(aftLanding + 1.5, 'servants', 'Speisesalon für Zofen und Kammerdiener', 1, '', 'inner')
    assign(aftLanding + 4.5, 'pantry', 'Anrichte für Zofen und Kammerdiener', 1, '', 'inner')
    assign(-63, 'headstaff', 'Kabine des Oberstewards', -1, '', true)
    assign(-60, 'headstaff', 'Kabine des Restaurantleiters', -1, '', true)
    assign(-57, 'headstaff', 'Kabine des Assistenzarztes', -1, '', true)
    assign(-36, 'pressing', 'Kleiderbügelei', -1, '', 'inner')
  }
  if (deck === 4) {
    assign(-8, 'pantry', 'Spülraum', 1)
    assign(54, 'stewardess', 'Stewardessen der ersten Klasse · D', 1, '', 'inner')
  }
  if (deck === 7) assign(-29.65, 'brine', 'Rücklauftanks der Solekühlung', -1, '', 'inner')
  if (deck === 8) {
    assign(99, 'cargo', 'Vorpiek', -1)
    // Six forward cargo spaces including the tween decks. Only the forepeak
    // and first hold extend down to lower orlop. The seventh space is aft.
    const holds = [93.6, 88, 82.5, 76.9, 71.3, 65.7, -99]
    // Stagger entrances to keep both longitudinal passages in use.
    holds.forEach((x, i) => assign(x, 'cargo', 'Frachtraum ' + (i + 1), i % 2 ? 1 : -1))
    assign(99, 'cargo', 'Unteres Orlop · Gepäck', 1)
    assign(93.6, 'cargo', 'Unteres Orlop · Ladung', 1)
    assign(-29.65, 'evaporators', 'Verdampferraum der Kälteanlage', -1, '', 'inner')
    assign(-62.7, 'florist', 'Blumenkühlraum', 1, '', 'inner')
    assign(-66, 'greens', 'Gemüsekühlraum', 1, '', 'inner')
    assign(-69, 'mutton', 'Kühlraum für Hammelfleisch', 1, '', 'inner')
    assign(-62.7, 'champagne', 'Champagnerkeller', -1, '', 'inner')
    assign(-66, 'soda', 'Mineralwasserkeller', -1, '', 'inner')
    assign(-69, 'restaurantstores', 'Kühlkammer des À-la-carte-Restaurants', -1, '', 'inner')
  }
  if (deck === 9) {
    assign(-29.65, 'compressors', 'Kältemaschinen der Firma J. & E. Hall', -1, '', 'inner')
    // Each bunker gets its own station opposite its boiler room entrance.
    // No. 6 is the only port-side entrance in the machinery passage.
    boilerDivisions.forEach(({ centre }, i) => {
      const side = i === 5 ? -1 : 1
      const door = assign(centre, 'gate', 'Kesselraum ' + (i + 1), side, 'boilers', i === 5 ? 'inner' : false)
      assign(door.x, 'coal', 'Bunker ' + (i + 1), -side)
    })
  }
}
