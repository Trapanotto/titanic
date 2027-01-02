import type { Room } from './manifest.ts'

// Anchor only in empty bays. Never move an occupied cabin, landing, trunk or gate.
// Coordinates denote the centre of an existing bay, in passage-model metres.
type Station = [side: -1 | 1, x: number, outer: boolean, task: string, name: string]
export const dutyStations: Record<number, Station[]> = {
  0: [
    [1, 49, true, 'club', 'Rauchzimmer der Offiziere'],
    [1, 47, false, 'tea', 'Anrichte der Offiziersmesse'],
    [-1, 51, false, 'steward', 'Kabine der Offiziersstewards'],
    [1, 51, false, 'sanitary', 'Toiletten der Offiziere'],
  ],
  1: [
    [-1, -60, false, 'fan', 'Achterer Lüfterraum'],
    [1, -60, false, 'tea', 'Anrichte am Verandacafé'],
  ],
  2: [[-1, -64, false, 'drinks', 'Anrichte am Rauchsalon der zweiten Klasse']],
  3: [
    [-1, -96, false, 'drinks', 'Büfett am Rauchraum der dritten Klasse'],
    [1, -66, true, 'tea', 'Anrichte an der Bibliothek'],
  ],
  4: [
    [1, -28, true, 'coalbin', 'Kohlenraum der Küche'],
    [1, -29, false, 'peeler', 'Gemüseputzraum'],
    [1, -24, true, 'larder', 'Küchenvorratsraum'],
    [1, -22, false, 'hoist', 'Ladestelle des Proviantaufzugs'],
    [-1, -18, false, 'still', 'Kalte Anrichte am Speisesaal'],
    [-1, -21, true, 'tea', 'Tee- und Milchküche'],
  ],
  5: [
    [-1, -6, true, 'waiter', 'Unterkunft der Speisesaalstewards'],
    [-1, -3, true, 'kitchen', 'Unterkunft der Küchenmannschaft'],
    [-1, 3, true, 'steward', 'Unterkunft der Kabinenstewards'],
    [-1, 12, true, 'waiter', 'Unterkunft der Stewards zweiter Klasse'],
    [-1, -8, false, 'kitchen', 'Unterkunft des Restaurantpersonals'],
  ],
  6: [
    [-1, 28, true, 'steward', 'Unterkunft der Stewards dritter Klasse'],
    [-1, 43, false, 'linen', 'Wäschekammer am Schwimmbad'],
    [-1, 46, false, 'linen', 'Wäscheraum der dritten Klasse'],
  ],
  7: [[1, -29, false, 'tools', 'Armaturenlager der Maschinenwerkstatt']],
  8: [[-1, 55, false, 'trunks', 'Gepäckraum der ersten und zweiten Klasse']],
}

export function seaService(deck: number, empty: Room[]) {
  for (const [side, x, outer, role, title] of dutyStations[deck] ?? []) {
    const bay = empty.find(
      (c) =>
        c.side === side &&
        (c.dir === c.side) === outer &&
        Math.abs(c.x - x) < 0.55 &&
        !c.kind &&
        !c.number &&
        !c.target &&
        !c.area,
    )
    if (!bay) throw Error('Unzulässige Station ' + title)
    bay.kind = role === 'sanitary' ? 'wash' : 'duty-' + role
    bay.title = title
  }
}
