import { lowerRooms } from './lowerRooms.ts'
import { seaService } from './seaService.ts'
import { breadthAt } from './beam.ts'
import { reserveStations } from './stations.ts'
import {
  engineDivision,
  forwardLanding,
  mailDoor,
  overCasing,
  squashDoor,
  stairDoor,
  stairTrunks,
  trunkHalfLength,
} from './shipSection.ts'
import { apartments, turnAft, turnFore, type Space } from './parlours.ts'
import { aftC, foreC, cRooms } from './cSuitePlan.ts'
import { firstClass } from './lodging.ts'
import { decks, places, place, levels } from './catalog.ts'

const additionalExits = [
  [-45.6, -5.6],
  [-51.5, -10.3],
]
export const trunks = stairTrunks
// Walk out from a longitudinal passage to the outer wall, alongside the full
// depth of a neighbouring cabin. Threshold and glass offsets include the trim.
export const aisleWall = 7.2
export const passageEnd = 11.73
export const deckPortal = (c: Room) => c.target === 'boat' || c.target === 'promenade'
export const halfLength = [68, 74, 82, 104, 110, 110, 110, 108, 102, 100]
export const hallId = (deck: number) => (deck === 5 ? 'road' : 'hall' + deck)
export const hallDeck = (id: string) => (id === 'road' ? 5 : /^hall[0-9]$/.test(id) ? Number(id[4]) : -1)
export const hallTitle = (deck: number) =>
  deck === 5 ? 'Scotland Road' : deck >= 8 ? 'Maschinengang' : 'Passagiergänge'
export type Room = {
  deck: number
  x: number
  side: number
  dir: number
  w: number
  z: number
  key: string
  title: string
  kind: string
  target: string
  number: number
  area?: Space
  depth?: number
}
export const berths = [0, 34, 97, 148, 100, 180, 188, 93, 0, 0]
const gates: Record<string, [number, number]> = {
  bridge: [65, -1],
  wireless: [40, -1],
  gym: [19.8, 1],
  stairs: [stairDoor, 1],
  writing: [19, -1],
  lounge: [4, 1],
  smoking: [-34, -1],
  veranda: [-66, 1],
  restaurant: [-40, -1],
  paris: [-40, 1],
  fore: [80, 1],
  stern: [-80, -1],
  cabin: [22, -1],
  purser: [33, 1],
  library: [-67, -1],
  reception: [27, 1],
  dining: [5, -1],
  second: [-65, 1],
  berths: [78, -1],
  pool: [41, 1],
  bath: [24, 1],
  third: [4, -1],
  mail: [mailDoor, 1],
  squash: [squashDoor, -1],
  steerage: [83, 1],
  store: [-75, -1],
  engine: [engineDivision.centre, 1],
}
// Order points are longitudinal metres. Keep factual counts separate from generative placement.
const sections: string[][] = [
  ['62|office|Kartenraum', '43|wash|Offiziersbad|Waschraum', '-55|office|Eingang der zweiten Klasse'],
  [
    '42|wash|Badezimmer|Waschraum|Toiletten',
    '-28|office|Achteres Treppenhaus',
    '-19|pantry|Salonbüfett|Gläserkammer|Teeküche',
    '-57|pantry|Anrichte an Backbord',
    '14|linen|Garderobe|Wäscheschrank|Bettwäsche',
    '-35|pantry|Bar im Rauchsalon',
    '-24|wash|Toiletten|Waschraum',
  ],
  [
    '-49|galley|Restaurantküche|Kalte Küche|Spülküche',
    '-43|pantry|Anrichte|Weinkammer|Silberkammer',
    '-61|mess|Rauchsalon der zweiten Klasse',
    '-38|office|Restaurantempfang',
    '26|wash|Badezimmer|Badezimmer',
    '56|linen|Bettwäsche|Handtücher|Garderobe',
    '-73|wash|Waschraum|Toiletten',
  ],
  [
    '99|work|Ankerwinde|Festmachgeschirr',
    '95|galley|Mannschaftsküche|Backstube',
    '91|mess|Seemannsmesse|Heizermesse',
    '88|crew|Matrosenquartier|Decksmannschaft',
    '35|office|Auskunft|Schreibbüro|Zahlmeistergehilfe',
    '9|wash|Toiletten|Waschraum',
    '-24|pantry|Etagenbüfett|Speisekammer',
    '-40|linen|Wäschekammer|Trockenraum',
    '-69|office|Bibliotheksbüro',
    '-94|mess|Rauchraum der dritten Klasse|Gemeinschaftsraum',
    '-101|work|Rudermaschine|Verholspill',
  ],
  [
    '103|crew|Heizerwache I|Heizerwache II|Heizerunterkunft|Heizerunterkunft',
    '95|wash|Brausebad|Waschraum|Toiletten',
    '-16|pantry|Anrichte erster Klasse|Porzellanlager|Silberputzraum|Tafelsilber|Kaffeeküche',
    '-34|galley|Hauptküche|Bratenküche|Gemüseküche|Fischküche|Bäckerei|Konditorei|Suppenküche|Metzgerei|Speiseeis',
    '-42|electric|Notdynamos',
    '-51|hospital|Krankenstation|Isolierzimmer|Behandlungszimmer|Apotheke',
    '-48|officers|Schiffsarzt|Hospitaldienst|Krankenpfleger',
    '-50|pantry|Anrichte zweiter Klasse|Spülküche',
    '-106|wash|Waschraum|Toiletten|Badezimmer',
    '41|linen|Wäschekammer|Garderobe',
  ],
  [
    '101|crew|Kohlenzieher I|Kohlenzieher II|Kohlenzieher III',
    '81|wash|Seemannsbad|Waschraum|Toiletten|Mannschaftsbad',
    '54|crew|Decksleute|Bootsleute|Quartiermeister|Stewards|Stewards',
    '50|stewardess|Stewardessen der ersten Klasse · E',
    '9|mess|Ingenieursmesse|Messe der Stewards|Messe der Unteroffiziere',
    '-19|officers|Leitender Ingenieur|Zweiter Ingenieur|Maschinisten|Elektriker',
    '-24|work|Maschinenzugang|Schreinerei|Heizertunnel',
    '-66|wash|Badezimmer|Toiletten|Waschraum',
    '-86|linen|Wäscherei|Trockenraum|Leinenlager',
  ],
  [
    '104|crew|Heizerwache III|Heizerunterkunft',
    '41|linen|Badewäsche|Badetücher|Bademäntel',
    '23|wash|Waschraum|Warmbad|Badezimmer|Brauseraum|Privatbad',
    '22|crew|Stewards|Bademeister',
    '19|stewardess|Stewardessen der zweiten Klasse · F',
    '-10|mess|Speisesaal achtern',
    '-19|galley|Küche der dritten Klasse|Spülküche|Bäckerei',
    '-20|pantry|Anrichte|Geschirrkammer',
    '-32|officers|Ingenieure|Maschinenassistenten',
    '-49|wash|Toiletten|Waschraum|Badezimmer',
    '-77|linen|Bettwäsche|Handtücher',
    '17|electric|Lüfterraum|Lüfterraum',
  ],
  [
    '104|crew|Oberheizer|Öler|Öler',
    '56|cargo|Reisegepäck|Postsäcke|Paketraum|Wertsendungen',
    '47|office|Postsortierung',
    '22|coal|Querbunker|Seitenbunker|Seitenbunker|Kohlenbunker|Kohlenbunker|Reservekohle',
    '-32|work|Maschinenwerkstatt|Werkzeuglager|Ersatzteile',
    '-46|cargo|Maschinenbedarf|Schiffsvorräte|Kabel und Tauwerk',
    '-59|pantry|Trockenvorräte|Getränkelager|Lebensmittel',
    '-97|wash|Waschraum|Toiletten',
  ],
  [
    '58|cargo|Postlager|Wertsachen',
    '18|coal|Reservebunker|Reservebunker|Reservebunker|Reservebunker',
    '-76|cargo|Achterschiffsvorräte|Schiffsausrüstung|Wäschereiartikel',
    '-65|pantry|Mehlkammer|Weinkeller|Obstkammer|Kartoffeln|Speck und Käse|Trockenlager|Konserven',
    '-72|cold|Kühlraum Fleisch|Kühlraum Fisch|Geflügel und Wild|Milch und Butter|Eiskammer|Gefrierraum',
  ],
  [
    '89|work|Heizergang|Pumpenraum|Rohrtunnel',
    '-51|electric|Turbinenraum|Kondensatoren',
    '-67|electric|Lichtmaschinen|Schaltraum',
    '-73|work|Wellentunnel Backbord|Wellentunnel Steuerbord|Mittlerer Wellentunnel|Lenzpumpen',
    '-93|cargo|Achterpiek|Wellenlager',
  ],
]
export const roomDepth = 4.57
export const depthScale = (c: Room) => (!c.area && c.depth ? c.depth / roomDepth : 1)
// The plan shows the approach to a side exit, not an extra room at sea.
export function footprint(c: Room) {
  const back = deckPortal(c) ? c.side * aisleWall : c.z + c.dir * (c.depth ?? roomDepth)
  return {
    left: c.x - c.w / 2,
    right: c.x + c.w / 2,
    low: Math.min(c.z, back),
    high: Math.max(c.z, back),
  }
}
export function deckPlan(deck: number) {
  const cells: Room[] = []
  const end = halfLength[deck]
  for (const side of [-1, 1])
    for (const dir of [side, -side]) {
      const spans =
        dir === side
          ? deck === 2
            ? [
                [-end, turnAft],
                [turnFore, end],
              ]
            : deck === 3
              ? [
                  [-end, aftC],
                  [foreC, end],
                ]
              : [[-end, end]]
          : [
              [-end, trunks[0] - trunkHalfLength],
              [trunks[0] + trunkHalfLength, deck === 2 ? turnAft : trunks[1] - trunkHalfLength],
              [forwardLanding, end],
            ]
      for (const [a, b] of spans) {
        const n = Math.floor(
          (b - a) / (deck === 3 ? 2.98 : deck === 5 || deck === 6 ? 3.08 : deck >= 8 ? 5.2 : 3.45),
        )
        // Match door centres on consecutive floors before fitting the
        // remaining bays into the different deck lengths.
        const aligned =
          a !== forwardLanding ? 0 : side < 0 && (deck === 6 || deck === 7) ? 5 : deck <= 6 ? 1 : 0
        const tail = a + 3 * aligned
        for (let i = 0; i < n; i++) {
          const w = i < aligned ? 3 : (b - tail) / (n - aligned)
          const x = i < aligned ? a + w * (i + 0.5) : tail + w * (i - aligned + 0.5)
          cells.push({
            deck,
            side,
            dir,
            w,
            x,
            z: 6 * side + 1.2 * dir,
            key: deck + '-' + cells.length,
            title: '',
            kind: '',
            target: '',
            number: 0,
          })
        }
      }
    }
  if (deck === 2) for (const s of [-1, 1]) cells.push(...apartments(s))
  if (deck === 3) for (const s of [-1, 1]) cells.push(...cRooms(s))
  if (deck === 8) {
    // Only the provision block has narrow chambers. Keep the fore and
    // after holds at full width and retain keys outside the remodelled run.
    for (const side of [-1, 1]) {
      const bays = cells.filter((c) => c.side === side && c.dir === -side && c.x > -80 && c.x < -58)
      const width = 22 / 7
      for (let i = 0; i < 7; i++) {
        const c = bays[i] ?? { ...bays[0], key: deck + '-' + cells.length }
        c.x = -80 + (i + 0.5) * width
        c.w = width
        if (!bays[i]) cells.push(c)
      }
    }
  }
  // Keep both outer corners of each fitted room inside the narrowing hull.
  const available = cells.filter((c) => {
    if (c.area) return true
    if (deck < 3 || c.dir !== c.side) return true
    const y = levels[deck]
    const span = Math.min(breadthAt(c.x - c.w / 2, y), breadthAt(c.x + c.w / 2, y))
    if (span >= aisleWall + roomDepth + 0.072) return true
    // Fitted workshops and coal stores below the bilge turn have shorter bays.
    if (deck !== 9 || span < aisleWall + 3.58) return false
    c.depth = span - aisleWall - 0.15
    return true
  })
  // Boiler and ventilation casings occupy both sides of the centreline.
  // Reserve their cells before ordinary rooms, even on unnumbered decks.
  const space = available.filter((c) => deck > 4 || c.dir === c.side || !overCasing(c.x, c.w, deck))
  function assign(
    x: number,
    kind: string,
    title: string,
    side = 0,
    target = '',
    outer: boolean | 'inner' = false,
  ) {
    const score = (c: Room) =>
      Math.abs(c.x - x) +
      (side && side !== c.side ? 1000 : 0) +
      (outer && (c.dir === c.side) !== (outer === true) ? 1000 : 0)
    const c = space.filter((c) => !c.kind).sort((a, b) => score(a) - score(b))[0]
    if (!c) throw Error('Kein Platz auf ' + decks[deck])
    Object.assign(c, { kind, title, target })
    return c
  }
  let serial = 0
  for (const p of places.filter((p) => p.deck === deck && gates[p.id])) {
    const [x, side] = gates[p.id]
    const c = assign(x, 'gate', p.title, side, p.id, p.id === 'cabin')
    if (['cabin', 'steerage'].includes(p.id)) c.number = ++serial
  }
  if (deck <= 6 && deck !== 1)
    assign(stairDoor, 'gate', 'Große Freitreppe · ' + decks[deck], 1, 'stairs', 'inner')
  if (deck === 6) assign(squashDoor, 'gate', 'Squashgalerie', -1, 'squash')
  if (deck === 5) assign(4, 'gate', 'Treppe zum Speisesaal der dritten Klasse', -1, 'third')
  if (deck === 8) assign(mailDoor, 'gate', 'Postlager auf Orlop', 1, 'mail')
  if (deck <= 1)
    for (const side of [-1, 1])
      for (const x of [-64, -26, 0, 13, 37, 57]) {
        const id = deck ? 'promenade' : 'boat'
        // Starboard passage between the fourth officer and the smoking room.
        const station = !deck && side === 1 && x === 57 ? 52.31 : x
        assign(station, 'gate', place(id).title, side, id, true)
      }
  if (deck === 0) {
    assign(62, 'office', 'Navigationszimmer', 1, '', true)
    assign(59, 'suite', 'Kapitänskajüte', 1, '', true)
    assign(58.63, 'suite', 'Schlafzimmer des Kapitäns', 1, '', 'inner')
    assign(54.88, 'suite', 'Privatbad des Kapitäns', 1, '', 'inner')
    assign(62.77, 'officers', 'Leitender Offizier', -1, '', true)
    assign(59.28, 'officers', 'Erster Offizier', -1, '', true)
    assign(54.88, 'officers', 'Zweiter Offizier', -1, '', 'inner')
    assign(52.31, 'officers', 'Dritter Offizier', -1, '', true)
    assign(55.79, 'officers', 'Vierter Offizier', 1, '', true)
    assign(48.82, 'officers', 'Fünfter Offizier', -1, '', true)
    assign(47.38, 'officers', 'Sechster Offizier', -1, '', 'inner')
    assign(45.3, 'mess', 'Offiziersmesse', 1, '', true)
    assign(40, 'officers', 'Funkerkabine', 1)
    assign(37, 'electric', 'Funkmaschinenraum', -1, '', 'inner')
    // Keep the glazed return around the stair head clear. Place the
    // cloakroom off the port entrance, opposite the exercise room.
    assign(41.8, 'electric', 'Akkumulatoren', -1, '', true)
    assign(24, 'linen', 'Garderobe', -1)
    assign(23, 'linen', 'Rettungsgürtel', -1)
  }
  if (deck === 5) {
    for (const x of [95, 92]) assign(x, 'crew', 'Matrosen', -1)
  }
  reserveStations(deck, assign)
  if (deck >= 3) lowerRooms(deck, available)
  for (const row of sections[deck]) {
    const [x, kind, ...names] = row.split('|')
    for (const name of names)
      assign(
        +x,
        kind,
        name,
        kind === 'stewardess' || (deck === 5 && kind === 'crew' && +x === 54)
          ? -1
          : (deck === 4 && (kind === 'hospital' || kind === 'officers')) || name.endsWith('Steuerbord')
            ? 1
            : name.endsWith('Backbord')
              ? -1
              : 0,
        '',
        kind === 'suite' && deck > 0,
      )
  }
  if (deck === 0) {
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'Backbord' : 'Steuerbord'
      assign(-13.95, 'tank', 'Frischwassertank an ' + name, side, '', true)
      assign(-20.93, 'deckchairs', 'Liegestuhllager an ' + name, side, '', true)
    }
    assign(-10.46, 'engineers', 'Rauchzimmer der Ingenieure', 1, '', true)
    assign(-10.46, 'crewmess', 'Anrichte am Bootsdeck', -1, '', true)
  }
  if (deck > 0 && deck <= 5) {
    firstClass(space, deck, deck === 5 ? 12 : deck === 4 ? 50 : berths[deck])
    serial = cells.filter((c) => c.number).length
  }
  const cabins = (n: number, category: number, x: number, side = 0) => {
    for (let i = 0; i < n; i++)
      assign(x, 'class' + category, 'Kabine · ' + category + '. Klasse', side).number = ++serial
  }
  if (deck === 4) {
    // Second class abaft its saloon, third class from there to the stern. The
    // third class rooms are placed first but carry the higher numbers.
    serial += 38
    cabins(12, 3, -118)
    serial -= 50
    cabins(38, 2, -76)
    serial += 12
  } else if (deck === 5) {
    cabins(19, 2, -59, 1)
    cabins(75, 3, 78)
    cabins(74, 3, -78)
  } else if (deck === 6) {
    cabins(64, 2, -59)
    cabins(62, 3, 80)
    cabins(62, 3, -100)
  } else if (deck === 7) {
    cabins(32, 3, 90)
    cabins(60, 3, -89)
  }

  const used = new Set(
    cells.filter((c) => c.number && !['class2', 'class3'].includes(c.kind)).map((c) => c.number),
  )
  const numbers = cells
    .filter((c) => c.number && ['class2', 'class3'].includes(c.kind))
    .sort((a, b) => b.x - a.x || b.side - a.side || b.dir - a.dir)
  for (const side of [-1, 1]) {
    let n = side === 1 ? 1 : 2
    for (const c of numbers.filter((c) => c.side === side)) {
      while (used.has(n)) n += 2
      c.number = n
      n += 2
    }
  }
  if (deck <= 1) {
    const kind = deck ? 'promenade' : 'boat'
    for (const side of [-1, 1])
      for (const x of additionalExits[deck]) assign(x, 'gate', place(kind).title, side, kind, true)
  }
  if (deck < 3) lowerRooms(deck, cells)
  seaService(deck, space)
  if (deck < 2) {
    for (const c of cells) if (deckPortal(c)) c.z = c.side * (passageEnd + 0.245)
  }
  return cells
}
export const layouts = decks.map((_, i) => deckPlan(i))
export const code = (c: Room) => decks[c.deck][0] + String(c.number).padStart(2, '0')
export const nameOf = (c: Room) => (c.number ? code(c) + ' · ' + c.title : c.title)
export const rooms = layouts.flat().filter((c) => c.kind)
export const boilerRooms = rooms.filter((r) => r.target === 'boilers').sort((a, b) => a.x - b.x)
export const roomByKey = new Map(rooms.map((c) => [c.key, c]))
export function nearestGate(deck: number, target: string, x: number, side: number) {
  return layouts[deck]
    .filter((c) => c.target === target)
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) + (b.side - a.side) * side * 100)[0]
}
