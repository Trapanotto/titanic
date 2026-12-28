// The traveller's journal: things worth trying on board. Each one is written up
// once it has been done, and names a place to walk to until then.
export type Experience = {
  key: string
  title: string
  hint: string
  entry: string
  // Where it happens: a named stop, otherwise a room.
  stop?: string
  target?: string
  // What the visitor does there. Events without a place are reported by name.
  on: [room: string, kind: string][]
}
export const experiences: Experience[] = [
  {
    key: 'keepsake',
    title: 'Eine Kabinenerinnerung entdecken',
    hint: 'In C41 zum Schreibtisch gehen und gerade auf die Rückwand schauen',
    entry: 'Auf dem Schreibtisch lag ein versiegelter Brief. Für einen Moment hatte die Nummer an der Tür eine Geschichte.',
    on: [['', 'keepsake']],
  },
  {
    key: 'helm',
    title: 'Das Steuerrad drehen',
    hint: 'Auf der Brücke',
    entry:
      'Ich durfte das Rad anfassen. Es dreht sich leichter als gedacht. Der Quartiermeister hat trotzdem keine Sekunde weggesehen.',
    stop: 'Steuerrad',
    on: [['bridge', 'helm']],
  },
  {
    key: 'whistle',
    title: 'Die Dampfpfeife ziehen',
    hint: 'Auf der Brücke',
    entry:
      'Einmal gezogen, und das ganze Deck hat nach oben geschaut. Ich habe unschuldig aufs Meer gesehen.',
    stop: 'Dampfpfeife',
    on: [['bridge', 'whistle']],
  },
  {
    key: 'nest',
    title: 'Im Krähennest läuten',
    hint: 'Leiter am Fockmast',
    entry:
      'Oben schwankt alles doppelt so weit. Ein Glockenschlag, dann wieder nur Wind. Hier oben zwei Stunden zu stehen, stelle ich mir lang vor.',
    target: 'fore',
    on: [['nest', 'strike']],
  },
  {
    key: 'sunset',
    title: 'Den Sonnenuntergang am Bug sehen',
    hint: 'Tageszeit auf Abend stellen, dann aufs Vorschiff',
    entry:
      'Die Sonne ging steuerbord voraus unter, genau dort, wohin wir fahren. Eine Zeit lang hat niemand etwas gesagt.',
    target: 'fore',
    on: [['fore', 'sunset']],
  },
  {
    key: 'gym',
    title: 'Ein Turngerät ausprobieren',
    hint: 'Gymnastikraum auf dem Bootsdeck',
    entry:
      'Fahrrad, Rudergerät, ein Pferd und sogar ein Kamel, alles mechanisch. Würdevoll sieht darauf niemand aus.',
    stop: 'Mechanisches Kamel',
    on: [['gym', 'sit']],
  },
  {
    key: 'night',
    title: 'Dem Funkverkehr lauschen',
    hint: 'Abends oder nachts in der Marconi-Station',
    entry:
      'Mit den Kopfhörern hört man Schiffe, die niemand sieht. Eines meldete Eis. Der Funker schrieb es auf und nahm das nächste Telegramm.',
    stop: 'Morsetaste',
    on: [['', 'radio']],
  },
  {
    key: 'telegram',
    title: 'Einen Gruß nach Hause funken',
    hint: 'Im Schreibzimmer am Sekretär beginnen',
    entry: 'Meine Worte sind schon an Land. Ich brauche noch Tage bis dorthin.',
    stop: 'Sekretär',
    on: [['', 'telegram']],
  },
  {
    key: 'dispatch',
    title: 'Die Rohrpost abschicken',
    hint: 'Beim Zahlmeister auf C',
    entry: 'Klappe auf, Büchse hinein, ein Zischen. Ich hätte gern noch eine zweite verschickt.',
    stop: 'Rohrpost',
    on: [['purser', 'dispatch']],
  },
  {
    key: 'lift',
    title: 'Mit dem Aufzug fahren',
    hint: 'Hinter der Großen Freitreppe',
    entry:
      'Ein Aufzug auf einem Schiff, mit Sitzbank. Zu Fuß wäre ich schneller gewesen, aber darum geht es nicht.',
    target: 'stairs',
    on: [['', 'lift']],
  },
  {
    key: 'piano',
    title: 'Am Flügel Platz nehmen',
    hint: 'Im Empfang auf D',
    entry: 'Zwei Damen haben ihr Gespräch unterbrochen. Ob aus Begeisterung, blieb offen.',
    stop: 'Flügel im Empfangssalon',
    on: [['reception', 'piano']],
  },
  {
    key: 'menu',
    title: 'Die Speisekarte lesen',
    hint: 'Im Speisesaal vor dem Buffet',
    entry: 'So viele Gänge. Nach dem Lesen war ich beinahe satt.',
    stop: 'Speisekarte am Buffet',
    on: [['dining', 'menu']],
  },
  {
    key: 'book',
    title: 'Ein Buch aufschlagen',
    hint: 'Bibliothek der zweiten Klasse auf C',
    entry: 'Eine Seite gelesen, dann aus dem Fenster gesehen, dann dieselbe Seite noch einmal gelesen.',
    stop: 'Lesepult',
    on: [['library', 'sit']],
  },
  {
    key: 'bunk',
    title: 'Ein Bett umbauen',
    hint: 'Oberkoje oder Sofa in einer Kabine',
    entry: 'Ein Griff, und aus der Wand klappt ein Bett. Die Kabine ist klein und trotzdem an alles gedacht.',
    on: [['', 'berth']],
  },
  {
    key: 'pool',
    title: 'Im Schwimmbad baden',
    hint: 'Auf dem F-Deck',
    entry: 'Seewasser, und es schwappt mit dem Schiff. Man schwimmt bergauf und gleich darauf bergab.',
    target: 'pool',
    on: [['pool', 'pool']],
  },
  {
    key: 'fountain',
    title: 'Im Kühlraum einen Schluck trinken',
    hint: 'Türkisches Bad auf dem F-Deck',
    entry: 'Blaue Kacheln, Bronzelampen, kaltes Wasser. Für einen Augenblick war ich nicht mehr auf See.',
    stop: 'Kühlraum',
    on: [['bath', 'fountain']],
  },
  {
    key: 'furnace',
    title: 'Eine Feuertür öffnen',
    hint: 'In den Kesselräumen',
    entry:
      'Die Hitze schlägt einem ins Gesicht wie eine Hand. Die Männer hier unten arbeiten vier Stunden daneben. Oben weiß das kaum jemand.',
    stop: 'Feuerstand 2.3 achtern',
    on: [['boilers', 'furnace']],
  },
  {
    key: 'dog',
    title: 'Den Hund auf der Promenade begrüßen',
    hint: 'Backbord auf dem Promenadendeck A',
    entry:
      'Ein Airedale mit einem Bart wie ein Admiral. Er hat sich kraulen lassen und dabei so ernst geschaut, als hätte er Dienst.',
    stop: 'Hund an Backbord',
    on: [['promenade', 'pet']],
  },
  {
    key: 'top',
    title: 'Den Kreisel drehen',
    hint: 'Steuerbord auf dem Promenadendeck A',
    entry:
      'Ein Junge hat mir seinen Kreisel geliehen. Er sagt, sein Rekord sei eine Minute. Ich habe ihn nicht gebrochen.',
    stop: 'Kreisel an Steuerbord',
    on: [['promenade', 'spin']],
  },
  {
    key: 'mail-round',
    title: 'Ein Paket für New York',
    hint: 'Fünf Aufgaben bei der Schiffspost auf G und Orlop',
    entry:
      'Nummer 43, zweiundzwanzig Unzen. Als sich der Sack am Kettenzug hob, konnte ich die Adresse schon auswendig.',
    on: [['mail', 'mail-round']],
  },
  {
    key: 'cat',
    title: 'Die Katze im Postraum finden',
    hint: 'Auf dem Sortiertisch',
    entry:
      'Zwischen Chicago und Boston schläft die Katze. Die Briefe darunter kommen heute wohl nicht mehr weg.',
    stop: 'Katze am Sortiertisch',
    on: [['mail', 'pet']],
  },
  {
    key: 'talk',
    title: 'Mit fünf Menschen sprechen',
    hint: 'Überall an Bord',
    entry: 'Fünf Gespräche, fünf ganz verschiedene Reisen. Alle auf demselben Schiff.',
    on: [['', 'talk']],
  },
  {
    key: 'photo',
    title: 'Ein Foto machen',
    hint: 'Fotomodus in den Einstellungen',
    entry: 'Ein Bild für zu Hause. Das Schönste daran ist wie immer das, was gerade nicht mehr draufpasst.',
    on: [['', 'photo']],
  },
  {
    key: 'swim',
    title: 'Über Bord springen',
    hint: 'An der offenen Reling des Bootsdecks',
    entry: 'Das war keine gute Idee. Das Wasser ist so kalt, dass man es zuerst gar nicht als kalt erkennt.',
    target: 'boat',
    on: [['', 'swim']],
  },
]
export class Journal {
  // In the order in which things happened.
  readonly done: string[]
  constructor(saved: unknown) {
    const known = new Set(experiences.map((e) => e.key))
    this.done = Array.isArray(saved) ? [...new Set(saved)].filter((k) => known.has(k)) : []
  }
  // Returns the experience if this was the first time.
  note(room: string, kind: string) {
    const found = experiences.find((e) => e.on.some(([r, k]) => k === kind && (!r || r === room)))
    if (!found || this.done.includes(found.key)) return
    this.done.push(found.key)
    return found
  }
  written() {
    return this.done.map((key) => experiences.find((e) => e.key === key)!)
  }
  open() {
    return experiences.filter((e) => !this.done.includes(e.key))
  }
}
