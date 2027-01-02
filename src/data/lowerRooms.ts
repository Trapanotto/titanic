import type { Room } from './manifest.ts'
import { funnelAxes, overCasing } from './shipSection.ts'

// Longitudinal coordinates are approximate stations in the compressed
// passage model. Access from a passage can be displaced from a room's
// historic centre. Side -1 is port. Prefer an inner cell for service spaces.
type Entry = [side: number, station: number, kind: string, title: string, outer?: boolean]
const additions: Partial<Record<number, Entry[]>> = {
  0: [
    [-1, -35.8, 'casing', 'Maschinenschacht · Backbord'],
    [1, -35.8, 'casing', 'Maschinenschacht · Steuerbord'],
    [-1, funnelAxes[1], 'casing', 'Kesselschacht · Backbord'],
    [1, funnelAxes[1], 'casing', 'Kesselschacht · Steuerbord'],
  ],
  1: [
    [-1, -39.3, 'casing', 'Turbinenschacht · Backbord'],
    [1, -39.3, 'casing', 'Turbinenschacht · Steuerbord'],
    [1, funnelAxes[1], 'casing', 'Kesselschacht · Steuerbord'],
  ],
  3: [
    [-1, -27, 'barber', 'Friseursalon der ersten Klasse'],
    [-1, -87, 'work', 'Ladewinde der achteren Luke'],
    [1, -84, 'cargo', 'Tauwerk und Kabel der achteren Luke'],
    [1, 90, 'work', 'Verholwinde im Vorschiff'],
  ],
  4: [
    [1, funnelAxes[1], 'casing', 'Schacht des zweiten Schornsteins'],
    [-1, 84, 'wash', 'Waschraum für Heizer an Backbord'],
    [1, 87, 'wash', 'Toiletten für Heizer an Steuerbord'],
    [-1, -25, 'galley', 'Spülküche für Kochgeschirr'],
    [1, -25, 'galley', 'Brotbackstube der Passagierküche'],
    [1, 5.9, 'pantry', 'Anrichte für Tafelgeschirr'],
    [-1, -5, 'pantry', 'Gläserausgabe am Speisesaal'],
  ],
  5: [
    [1, -27, 'barber', 'Friseursalon der zweiten Klasse'],
    [-1, -8, 'office', 'Büro der Ingenieure', true],
    [-1, 0, 'pantry', 'Anrichte der Ingenieursmesse', true],
    [1, -8, 'stewardess', 'Stewardessen der zweiten Klasse · E', true],
    [1, 1, 'linen', 'Wäscheschrank für den Kabinendienst'],
  ],
  6: [
    [-1, 11, 'electric', 'Lüfterraum'],
    [1, 11, 'electric', 'Lüfterraum'],
    [-1, 31, 'crew', 'Kabine der Badestewards', true],
    [1, 49, 'linen', 'Badetücher für das Schwimmbad'],
  ],
  7: [
    [-1, -18, 'cargo', 'Maschinenbedarf für die Kolbenmaschinen'],
    [1, -18, 'work', 'Werkzeugraum der Ingenieure'],
    [-1, -5, 'coal', 'Zwischendeckbunker achtern an Backbord', true],
    [1, -5, 'coal', 'Zwischendeckbunker achtern an Steuerbord', true],
    [-1, 9, 'coal', 'Zwischendeckbunker mittschiffs an Backbord', true],
    [1, 9, 'coal', 'Zwischendeckbunker mittschiffs an Steuerbord', true],
    [-1, 33, 'coal', 'Vorderer Zwischendeckbunker an Backbord', true],
    [1, 40, 'coal', 'Vorderer Zwischendeckbunker an Steuerbord', true],
  ],
  // Orlop was discontinuous. Preserve the open machinery casings. The
  // evaporators and the brine pumps stood in a recess at Orlop level.
  8: [
    [-1, -40.2, 'casing', 'Wartungssteg der Turbine · Backbord'],
    [1, -40.2, 'casing', 'Wartungssteg der Turbine · Steuerbord'],
    [-1, -3.7, 'casing', 'Achterer Kesselschacht · Backbord'],
    [1, -3.7, 'casing', 'Achterer Kesselschacht · Steuerbord'],
    [-1, 37.8, 'casing', 'Vorderer Kesselschacht · Backbord'],
    [1, 37.8, 'casing', 'Vorderer Kesselschacht · Steuerbord'],
    [-1, -86, 'cold', 'Kühlraum für verderbliche Fracht'],
    [-1, -26, 'work', 'Pumpenraum der Solekühlung'],
    [1, -21, 'work', 'Rohrtunnel der Kälteanlage'],
    [-1, 47, 'coal', 'Kohlenreserve im dritten Laderaum'],
    [1, 49, 'cargo', 'Fracht am Bunkerschacht'],
  ],
  9: [
    [-1, -35, 'casing', 'Ventilstand der Kolbenmaschinen'],
    [-1, 64.8, 'casing', 'Vorderer Rohrgang · Backbord'],
    [-1, -61, 'work', 'Pumpenraum der Kühlanlage'],
    [1, -61, 'electric', 'Schaltraum der Lichtmaschinen'],
    [-1, -24, 'work', 'Lenzpumpen der Maschinenabteilung'],
    [1, -24, 'work', 'Pumpenraum der Speisewasseranlage'],
    [-1, -4, 'coal', 'Querbunker im achteren Heizraum'],
    [-1, 55, 'work', 'Rohrtunnel am Reservebunker'],
    [1, 54, 'coal', 'Reservekohle vor Kesselraum 6'],
    [1, 71, 'work', 'Heizergang zum Vorschiff'],
  ],
}

export function lowerRooms(deck: number, cells: Room[]) {
  for (const [side, x, kind, title, outer = false] of additions[deck] ?? []) {
    const candidates = cells.filter(
      (c) =>
        c.side === side &&
        !c.kind &&
        !c.target &&
        !c.number &&
        !c.area &&
        (deck > 4 || kind === 'casing' || c.dir === c.side || !overCasing(c.x, c.w, deck)),
    )
    const score = (c: Room) => Math.abs(c.x - x) + ((c.dir === c.side) === outer ? 0 : 3)
    const room = candidates.sort((a, b) => score(a) - score(b))[0]
    if (!room || Math.abs(room.x - x) > 4) throw Error('Kein freier Platz für ' + title)
    Object.assign(room, { kind, title })
  }
}
