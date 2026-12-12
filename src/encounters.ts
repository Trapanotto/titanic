import { places } from './catalog.ts'

export type Encounter = { name: string; opening: string; answer: string; target: string }
const meetings: Record<string, Encounter> = {
  officer: {
    name: 'Offizier',
    opening: 'Eine klare Sicht heute. Von der Brücke aus können Sie bis über den Bug sehen.',
    answer: 'Wo wird das Schiff gesteuert?',
    target: 'bridge',
  },
  guest: {
    name: 'Reisender',
    opening:
      'Sie suchen einen ruhigen Platz? In der ersten Klasse gibt es gleich neben dem Salon ein Zimmer zum Lesen und Schreiben.',
    answer: 'Zum Schreibzimmer',
    target: 'writing',
  },
  lady: {
    name: 'Reisende',
    opening: 'Bei diesem Licht möchte ich einen Tee am Fenster trinken. Kommen Sie mit ins Café Parisien?',
    answer: 'Zum Café Parisien',
    target: 'paris',
  },
  steward: {
    name: 'Steward',
    opening: 'Die Gäste treffen sich vor dem Abendessen unten im Empfangssalon. Darf ich Ihnen den Weg zeigen?',
    answer: 'Zum Empfangssalon',
    target: 'reception',
  },
  worker: {
    name: 'Maschinist',
    opening:
      'Das Klopfen unter den Füßen kommt von den Kolbenmaschinen. Am deutlichsten spürt man es unten bei den Kurbelwellen.',
    answer: 'Zum Maschinenraum',
    target: 'engine',
  },
}
export function encounter(id: string, role: string, night: boolean) {
  if (id === 'engine')
    return {
      name: 'Maschinist',
      opening:
        'Die Kolben hier unten laufen nur, solange der Dampf aus den sechs Kesselräumen kommt. Wollen Sie sehen, wo er entsteht?',
      answer: 'Zu den Kesseln',
      target: 'boilers',
    }
  if (id === 'bridge')
    return {
      name: 'Offizier',
      opening:
        'Die Nachrichten von anderen Schiffen kommen über die Marconi-Station zu uns. Sie finden die Funker hinter dem ersten Schornstein.',
      answer: 'Zum Funkraum',
      target: 'wireless',
    }
  if (id === 'wireless')
    return {
      name: 'Funker',
      opening:
        'Wenn Sie eine Nachricht nach Hause schicken möchten, geben Sie Ihr Telegramm bitte auf dem C-Deck ab.',
      answer: 'Zum Zahlmeister',
      target: 'purser',
    }
  if (night && id !== 'promenade' && ['lady', 'guest'].includes(role))
    return {
      name: meetings[role].name,
      opening: 'Es wird kalt auf dem Atlantik. Wollen wir noch eine Runde auf der geschützten Promenade gehen?',
      answer: 'Zur Promenade',
      target: 'promenade',
    }
  if (meetings[role]?.target === id)
    return {
      name: meetings[role].name,
      opening: 'Haben Sie schon die Uhr unter der Kuppel gesehen? Die beiden Figuren stehen für Ehre und Ruhm.',
      answer: 'Zur großen Freitreppe',
      target: 'stairs',
    }
  return meetings[role]
}
// The walking guide treats an exit as a station link. Distances apply inside the current scene.
export function exitAt(id: string, x: number, z: number, yaw: number) {
  const toward = Math.cos(yaw)
  if (id === 'orbit' || id === 'film') return ''
  if (id === 'stairs' && z < 1.3 && z > -0.7 && Math.abs(x) > 2.6 && toward < -0.32) return 'boat'
  if (id === 'boat' || id === 'promenade') {
    const d = id === 'boat' ? 7 : 9.175
    if (Math.abs(z) - d > 2.85 || Math.sin(yaw) * Math.sign(z) < 0.46) return ''
    const start = x < -18 ? (id === 'boat' ? -72 : -77.9) : id === 'boat' ? -18 : -17.9
    const i = Math.round((x - start - 1.1) / 2.2),
      door = start + 1.1 + 2.2 * i
    if (Math.abs(door % 13) >= 1.25 || Math.abs(door - x) > 1.46) return ''
    if (id === 'boat')
      return door > 50
        ? 'bridge'
        : door > 37
          ? 'wireless'
          : door > 23
            ? 'stairs'
            : door > 9
              ? 'gym'
              : 'promenade'
    return door > 25
      ? 'stairs'
      : door > 6
        ? 'writing'
        : door > -21
          ? 'lounge'
          : door > -53
            ? 'smoking'
            : 'veranda'
  }
  const p = places.find((p) => p.id === id)
  if (!p || id === 'fore' || id === 'squash' || z < p.length / 2 - 2 || Math.abs(x) > 1.37 || toward > -0.5)
    return ''
  return ['boat', 'promenade', 'suite', 'purser', 'reception', 'road', 'pool', 'mail', 'store', 'engine'][
    p.deck
  ] === id
    ? 'boat'
    : ['boat', 'promenade', 'suite', 'purser', 'reception', 'road', 'pool', 'mail', 'store', 'engine'][p.deck]
}
export function cutaway(deck: number) {
  const level = 78 + deck * 6.2
  return `<svg class="section" role="img" aria-label="Lage des gewählten Decks im Schiff" viewBox="0 0 650 152">
 <defs><clipPath id="ship-line"><path d="M30 92h127V76h339v16h124l-6 45H77l-24-19-19-9Z"/></clipPath></defs>
 <g fill="none" stroke="#b7c6d0" stroke-width="1">
 <path d="M30 92h127V76h339v16h124l-6 45H77l-24-19-19-9Z"/>
 <path d="M169 76v-8h312v8M107 92 97 11l30 79m399 2-10-81 38 80M97 20q196 9 419 0"/>
 <g fill="#a98f6a">${[236, 292, 348, 404].map((x) => '<path d="M' + x + ' 68l-8-43h18l8 43Z"/><path fill="#192b3b" d="M' + (x - 8) + ' 25h18l2 12h-18Z"/>').join('')}</g>
 <g clip-path="url(#ship-line)">
 ${Array.from({ length: 10 }, (_, i) => '<path opacity=".4" stroke-dasharray="2 4" d="M26 ' + (78 + 6.2 * i) + 'h604"/>').join('')}
 <path d="M26 ${level}h604" stroke="#f1c77f" stroke-width="5"/>
 </g><path d="M11 117h627" opacity=".33"/>
 </g></svg>`
}
