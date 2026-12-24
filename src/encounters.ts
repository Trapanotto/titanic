export type Encounter = { name: string; opening: string; answer: string; target: string }
const meetings: Record<string, Encounter> = {
  officer: {
    name: 'Offizier',
    opening: 'Eine klare Sicht heute. Von der Brücke aus können Sie bis über den Bug sehen.',
    answer: 'Zur Kommandobrücke',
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
    opening:
      'Die Gäste treffen sich vor dem Abendessen unten im Empfangssalon. Darf ich Ihnen den Weg zeigen?',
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
export function encounter(id: string, role: string, night: boolean, evening = false) {
  if (role === 'reader')
    return id === 'promenade'
      ? {
          name: 'Zeitungsleser',
          opening:
            'Die Zeitung ist von vorn bis hinten durchgelesen. Ob ich in der Bibliothek noch einen Reisebericht über New York finde?',
          answer: 'Zur Bibliothek',
          target: 'library',
        }
      : {
          name: 'Zeitungsleser',
          opening: night
            ? 'Bei dem Licht kann ich kaum noch die kleinen Buchstaben erkennen. Im Schreibzimmer brennt sicher noch eine Lampe.'
            : 'Meine Tochter wartet schon auf eine Nachricht von Bord. Ich will ihr ein Telegramm schicken. Im Schreibzimmer liegt Papier bereit.',
          answer: 'Zum Schreibzimmer',
          target: 'writing',
        }
  if (role === 'musician')
    return {
      name: 'Musiker der Bordkapelle',
      opening:
        'Das Liederbuch der Reederei hat mehr als dreihundert Nummern, und wir sollen jede auf Zuruf spielen. Der Flügel ist gerade frei. Setzen Sie sich, dann machen wir solange Pause.',
      answer: '',
      target: '',
    }
  if (evening && ['boat', 'fore', 'promenade'].includes(id) && ['lady', 'guest'].includes(role))
    return {
      name: meetings[role].name,
      opening:
        'Sehen Sie nur, die Sonne steht genau über unserem Weg. So ruhig soll das Meer hier selten sein. Unten rufen sie gleich zum Abendessen.',
      answer: 'Zum Speisesaal',
      target: 'dining',
    }
  if (id === 'nest')
    return {
      name: 'Matrose im Ausguck',
      opening: evening
        ? 'Jetzt blendet sie noch, in einer halben Stunde ist es stockdunkel. Dann heißt es starren, bis einem die Augen tränen.'
        : night
          ? 'Kein Mond, kein Wind, nicht einmal Brandung. Ein Eisberg wäre heute Nacht erst zu sehen, wenn er die Sterne verdeckt. Ein Fernglas hat man uns nicht mitgegeben.'
          : 'Zwei Stunden Wache, dann werden wir abgelöst. Der Kasten für das Fernglas ist leer, es fehlt seit Southampton. Schauen Sie sich um: weiter oben kommt an Bord niemand hin.',
      answer: '',
      target: '',
    }
  if (id === 'writing' && role === 'steward')
    return {
      name: 'Steward',
      opening:
        'Sie möchten nach Hause telegrafieren? Am Sekretär am Fenster können Sie Ihren Gruß aufschreiben. Den Zettel nimmt der Zahlmeister auf C entgegen.',
      answer: 'Zum Zahlmeister',
      target: 'purser',
    }
  if (id === 'purser')
    return {
      name: 'Angestellter des Zahlmeisters',
      opening:
        'Legen Sie Ihren Zettel bitte hier am Schalter ab. Der Funker oben kann Ihnen zeigen, wie die Zeichen über den Atlantik gehen.',
      answer: 'Zur Funkstation',
      target: 'wireless',
    }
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
      opening:
        'Es wird kalt auf dem Atlantik. Wollen wir noch eine Runde auf der geschützten Promenade gehen?',
      answer: 'Zur Promenade',
      target: 'promenade',
    }
  if (meetings[role]?.target === id)
    return {
      name: meetings[role].name,
      opening:
        'Haben Sie schon die Uhr unter der Kuppel gesehen? Die beiden Figuren stehen für Ehre und Ruhm.',
      answer: 'Zur großen Freitreppe',
      target: 'stairs',
    }
  return meetings[role]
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
