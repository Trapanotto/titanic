import { code, hallId, rooms } from './manifest.ts'
import { Navigator, type Mark, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'
import { watchStops } from './watch.ts'

export const roles = [
  {
    id: 'first',
    name: 'Clara Vogt',
    title: '1. Klasse',
    cabin: 'C41',
    ticket: 'I · 041',
    trade: 'Fotografin',
    purpose: 'Du möchtest deinem Bruder in New York zeigen, wie sich das Meer im Lauf eines Tages verändert.',
    friend: 'Ada',
    voice: 'Ich kann nicht stillhalten, wenn jemand die Kamera hebt.',
    job: 'Mit Ada ein Porträt am Fenster aufnehmen',
    places: ['Sekretär', 'Gebogene Bücherwand', 'Fensterplatz', 'Marmorkamin', 'Tisch für zwei'],
  },
  {
    id: 'second',
    name: 'Jakob Stern',
    title: '2. Klasse',
    cabin: 'D92',
    ticket: 'II · 092',
    trade: 'Lehrer',
    purpose: 'Für deine neue Klasse in Boston sammelst du Geschichten über die Überfahrt.',
    friend: 'Oskar',
    voice: 'Wenn ich vorlese, höre ich meinen Vater wieder. Er war auch Lehrer.',
    job: 'Oskar eine Geschichte vorlesen',
    places: ['Lesepult', 'Bücherschrank', 'Konsolspiegel', 'Eichenfenster', 'Lange Tafeln'],
  },
  {
    id: 'third',
    name: 'Mila Novak',
    title: '3. Klasse',
    cabin: 'D96',
    ticket: 'III · 096',
    trade: 'Schneiderin',
    purpose:
      'Deine Schwester hat dir einen Platz in ihrer Werkstatt versprochen. Dein Schnittbuch reist mit.',
    friend: 'Rosa',
    voice: 'Der Ärmel meines Mantels ist eingerissen. Kannst du mir zeigen, wie man ihn flickt?',
    job: 'Rosas Mantel ausbessern',
    places: [
      'Reisetruhen',
      'Vierbettkabine',
      'Waschtisch im Vorschiff',
      'Stühle am Quergang',
      'Achterer Speisesaal',
    ],
  },
  {
    id: 'crew',
    name: 'Emil Brandt',
    title: 'Besatzung',
    cabin: 'Vorschiff',
    ticket: 'D · 027',
    trade: 'Steward',
    purpose:
      'Du trittst deinen ersten Dienst an. Ein kleines Heft soll dir helfen, dir die Namen der Reisenden zu merken.',
    friend: 'Theo',
    voice: 'Wir wissen, wo jede Serviette liegt. Aber wer merkt sich eigentlich unsere Namen?',
    job: 'Theo bei der Ausgabe ablösen',
    places: [
      'Rohrpost',
      'Brieffächer',
      'Anrichte des Restaurants',
      'Küche des Restaurants',
      'Restaurantempfang',
    ],
  },
] as const
export type Role = (typeof roles)[number]
export type RecordOfTravel = { name: string; choices: number[] }
export type Travels = Partial<Record<Role['id'], RecordOfTravel>>
export const titles = [
  'Southampton',
  'An Bord',
  'Erste Begegnungen',
  'Auf dem Atlantik',
  'Der letzte Abend',
  'Ein Stoß im Dunkeln',
  'Zum Bootsdeck',
  'Epilog',
]
export const dates = [
  '10. April · Southampton',
  '10. April · Ablegen',
  '11. April · Auf See',
  '13. April · Nordatlantik',
  '14. April · Abend',
  '14. April · 23.40 Uhr',
  '15. April · Nach Mitternacht',
  'Rückblick · April 1912',
]
export function cleanName(name: string) {
  return Array.from(name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim())
    .slice(0, 28)
    .join('')
}
export function restoreTravels(raw: unknown): Travels {
  const result: Travels = {}
  if (!raw || typeof raw !== 'object') return result
  for (const role of roles) {
    const entry = (raw as Travels)[role.id]
    if (!entry || typeof entry.name !== 'string' || !entry.name || cleanName(entry.name) !== entry.name)
      continue
    const a = entry.choices
    if (Array.isArray(a) && a.length <= 7 && a.every((x) => x === 0 || x === 1))
      result[role.id] = { name: entry.name, choices: [...a] }
  }
  return result
}
type Destination = Mark & { yaw: number; pitch?: number }
function stop(name: string) {
  return tourStops.find((s) => s.name === name)!
}
function quarters(role: Role): Destination {
  if (role.id === 'crew') return stop('Matrosen · achtere Kojen')
  const goal = rooms.find((c) => c.number && code(c) === role.cabin)!
  return {
    id: hallId(goal.deck),
    goal,
    room: goal.key,
    tier: 0,
    label: 'Kabine ' + role.cabin,
    x: goal.x,
    z: goal.z + goal.dir * 0.65,
    yaw: goal.dir === 1 ? Math.PI : 0,
    pitch: -0.16,
  }
}
export function destinationFor(role: Role, choices: number[]): Destination {
  switch (choices.length) {
    case 1:
    case 5:
      return quarters(role)
    case 2:
      return stop(role.places[choices[1]])
    case 3:
      return stop(role.places[2 + choices[2]])
    case 4:
      return stop(role.places[4])
    case 6:
      return { ...watchStops[7], yaw: Math.PI, pitch: -0.05 }
    default:
      throw Error('Kein begehbares Kapitel')
  }
}
export class TravelRoute extends Navigator {
  readonly role: Role
  readonly entry: RecordOfTravel
  readonly point: Destination
  constructor(role: Role, entry: RecordOfTravel) {
    const point = destinationFor(role, entry.choices)
    super(point.goal, { ...point, label: `${entry.choices.length + 1}/8 · ${point.label}` })
    this.role = role
    this.entry = entry
    this.point = point
  }
  override reached() {
    return false
  }
  station(id: string, p: Position, tier: number, room?: string) {
    const point = this.point
    if (
      id !== point.id ||
      tier !== point.tier ||
      point.room !== room ||
      Math.hypot(point.x - p.x, point.z - p.z) > 1.16
    )
      return
    return {
      ready: true,
      label: [
        '',
        'Gepäck auspacken',
        this.role.friend + ' ansprechen',
        'Verabredung wahrnehmen',
        this.role.id === 'crew' ? 'Schicht übergeben' : 'Abendessen beginnen',
        'Rettungsweste anlegen',
        'Am Bootsdeck melden',
      ][this.entry.choices.length],
      toward: point,
      distance: 0,
    }
  }
}
export function scene(role: Role, a: number[]) {
  const { friend: f, places: p } = role
  switch (a.length) {
    case 0:
      return {
        speaker: 'Gepäckannahme',
        line: '„Die große Truhe kommt in den Laderaum. Eine Kleinigkeit können Sie bei sich behalten. Was darf es sein?“',
        answers: ['Das Familienfoto mitnehmen', 'Das kleine Notizbuch behalten'],
      }
    case 1:
      return {
        speaker: 'Ein gefalteter Zettel',
        line: `Du legst ${a[0] ? 'das Notizbuch' : 'das Familienfoto'} neben dein Bett. Zwischen zwei Hemden findest du einen Zettel. „Ich bin auch an Bord! Wo treffen wir uns morgen?“ Darunter steht ${f}. Ihr habt euch am Kai kennengelernt.`,
        answers: ['Treffpunkt · ' + p[0], 'Treffpunkt · ' + p[1]],
      }
    case 2:
      return {
        speaker: f,
        line: `„${role.voice}“ ${f} deutet auf deine Tasche. „${a[0] ? 'Darf ich etwas in dein Heft schreiben?' : 'Wer ist das auf dem Bild?'}“`,
        answers: [a[0] ? 'Das Heft aufschlagen' : 'Von zu Hause erzählen', 'Erst einmal zuhören'],
      }
    case 3:
      return {
        speaker: f,
        line:
          (a[2]
            ? '„Danke, dass du mich bei unserem Treffen hast ausreden lassen.'
            : '„Ich muss immer noch an unser Treffen denken.') +
          ' Die Zeit hier vergeht so schnell. Bleibst du ein wenig?“',
        answers: [role.job, 'Gemeinsam eine Nachricht für zu Hause verfassen'],
      }
    case 4:
      return {
        speaker: role.id === 'crew' ? 'Ende der Abendschicht' : 'Beim Abendessen',
        line: `${a[3] ? 'Die Nachricht steckt noch in deiner Tasche.' : { first: 'Ada hat das Porträt ihrer Schwester versprochen.', second: 'Oskar hat die letzten Sätze deiner Geschichte auswendig gelernt.', third: 'Rosa zeigt dir stolz die neue Naht an ihrem Ärmel.', crew: 'Theo hält dir zum Dank eine Schale Suppe warm.' }[role.id]} Ein Steward berichtet von Eiswarnungen über Funk. ${f} fragt leise „Falls wir uns verlieren, wo treffen wir uns?“`,
        answers: ['Auf dem Bootsdeck verabreden', 'Vereinbaren, am Treppenaufgang aufeinander zu warten'],
      }
    case 5:
      return {
        speaker: 'Eine Stimme im Gang',
        line: `Ein kurzes Schaben geht durch den Rumpf. Wenig später verstummen die Maschinen. Du ziehst deine Rettungsweste über. ${a[4] ? 'Am Treppenaufgang wartet ' + f + ' bereits.' : 'Du erinnerst dich an eure Verabredung oben.'} Im Gang fragt jemand nach dem Weg.`,
        answers: ['Den Weg gemeinsam gehen', 'Einen Steward um Hilfe für die Gruppe bitten'],
      }
    case 6:
      return {
        speaker: f,
        line: `${a[5] ? 'Der Steward bringt die Gruppe zu euch.' : 'Die Gruppe ist mit dir oben angekommen.'} ${f} winkt dir zu. „Da bist du ja! Hast du ${a[0] ? 'dein Heft' : 'das Bild'} noch?“ Neben euch versucht ein Besatzungsmitglied, die Familien zusammenzuhalten.`,
        answers: ['Die Namen der Gruppe weitergeben', 'Bei den Wartenden bleiben und ihnen zuhören'],
      }
    default:
      throw Error('Reise abgeschlossen')
  }
}
export function logEntries(role: Role, a: number[]) {
  return a.map((answer, i) => scene(role, a.slice(0, i)).answers[answer])
}
