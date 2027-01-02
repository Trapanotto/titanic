/** Texts of the previous version that are not part of the spoken story. The letter's addressee is called Marie here: Clara is the girl of the guided story. */
export const memories = {
  start: 'Mit dem Tee auf dem Weg zur Brücke',
  late: 'In der Kabine aufgewacht',
  ice: 'Den Eisberg von der Brücke aus gesehen',
  captain: 'Vom Kapitän die Lage erfahren',
  sos: 'Im Funkraum den Notruf gesendet',
  clara: 'Clara im Salon gefunden',
  rocket: 'Eine weiße Notrakete gezündet',
  reunion: 'Clara zu ihrer Mutter gebracht',
  trunk: 'In der Reisekiste Pauls Hafenbild entdeckt',
  harbour: 'Skizze gefunden · Der Hafen',
  passage: 'Skizze gefunden · Der lange Gang',
  horizon: 'Skizze gefunden · Der Horizont',
  jacket: 'Schwimmweste angelegt',
  letter: 'Emilies Brief eingesteckt',
  delivery: 'Den Brief dem Steward anvertraut',
  bell: 'Die Nachbarn mit der Glocke gewarnt',
  nora: 'Nora vor Kabine A 20 abgeholt',
  brother: 'Nora zu ihrem Bruder gebracht',
  readers: 'Die drei Lesezeichen im Gästebuch zugeordnet',
  loading: 'Beim ersten Rettungsboot geholfen',
  seven: 'In Boot 7 gestiegen',
  d: 'In Boot D gestiegen',
  stayed: 'An Bord geblieben und geholfen',
  rowed: 'Gemeinsam vom Schiff weggerudert',
  steamer: 'Im Fernglas die Lichter eines unbekannten Dampfers entdeckt',
  lamp: 'Mit der Handlampe SOS zum unbekannten Dampfer gesendet',
  kite: 'Linas Papierdrachen aus fünf Sternen nachgezeichnet',
  sail: 'Ein Segelboot aus sieben Sternen nachgezeichnet',
  whale: 'Einen Wal aus neun Sternen nachgezeichnet',
  end: 'Ende der Nacht',
  mirror: 'Die Carpathia mit dem Signalspiegel gegrüßt',
  morning: 'Von der Carpathia aufgenommen',
} as const
export type Key = keyof typeof memories

/** Minutes after 23:00. Times as established by the inquiries; the last column says which part of the ship it concerns. */
export const events: readonly { at: number; title: string }[] = [
  { at: 40, title: 'Zusammenstoß mit dem Eisberg' },
  { at: 65, title: 'Die Boote werden vorbereitet' },
  { at: 75, title: 'Der erste Notruf geht hinaus' },
  { at: 105, title: 'Boot 7 wird als erstes gefiert' },
  { at: 107, title: 'Die erste Notrakete steigt auf' },
  { at: 185, title: 'Boot D wird als letztes gefiert' },
  { at: 198, title: 'Das Licht erlischt' },
  { at: 200, title: 'Die Titanic sinkt' },
]

export const sketches = [
  { key: 'harbour', title: 'Der Hafen', hint: 'Im Salon, auf einem Tisch am Fenster', note: 'Mutter winkt mit beiden Händen. Ich habe ihr ein drittes Taschentuch gezeichnet, damit man sie vom Schiff aus erkennt.' },
  { key: 'passage', title: 'Der lange Gang', hint: 'An der großen Treppe', note: 'Zwölf Schritte von der Glocke bis zur Treppe. Paul sagt, es sind nur acht. Er macht aber auch viel größere Schritte.' },
  { key: 'horizon', title: 'Der Horizont', hint: 'Auf dem Bootsdeck, Backbord, an der Wand des Deckshauses', note: 'Heute durfte ich bis an die Reling. Das Meer reicht bis zum Rand des Blattes. Für morgen brauche ich ein größeres.' },
] as const
export type Sketch = (typeof sketches)[number]['key']
export const SKETCH_END = 'Auf den Rückseiten ergeben die Bleistiftbuchstaben einen Namen: „Lina, 9 Jahre“. Unter der letzten Zeichnung steht klein „Für Paul, damit er die Reise nie vergisst.“'

export const letter = 'Liebe Marie,\n\nheute habe ich an Deck versucht, dir das Meer zu zeichnen. Nach drei Strichen war das Blau meines einzigen Buntstifts aufgebraucht. Jetzt schicke ich dir die Zeichnung so, wie sie ist.\n\nWenn wir uns wiedersehen, malen wir sie zusammen fertig.\n\nDeine Emilie'
export const postscripts = {
  none: { label: 'Ohne Nachsatz', text: '', reply: 'Marie faltet das Blatt auseinander. Sie holt ihre Stifte und zeichnet eine kleine Möwe über die drei blauen Linien.' },
  song: { label: 'Unser Lied', text: 'P. S. Weißt du noch, wie wir am Klavier immer um die rechte Hand gestritten haben? Diesmal gehört sie dir.', reply: 'Marie setzt sich ans Klavier. Sie spielt die linke Hand und lässt rechts auf der Bank Platz für Emilie.' },
  garden: { label: 'Der Garten', text: 'P. S. Heb mir im Garten ein kleines Beet auf. In meiner Tasche stecken noch die Samen der blauen Kornblumen.', reply: 'Marie steckt vier kleine Stäbe in die Erde. Auf ein Stück Holz schreibt sie „Emilies Kornblumen“ und stellt es ans Beet.' },
} as const
export type Postscript = keyof typeof postscripts

export const trunk = {
  text: 'Auf dem Deckel steht in Bleistift „Für Lina“. Darunter hat Paul drei Zeilen geschrieben:\nErst, was uns im Hafen hält.\nDann, was uns auf See trägt.\nZuletzt, was nachts am Himmel steht.',
  signs: [['☸', 'Rad'], ['≋', 'Wellen'], ['⚓︎', 'Anker'], ['★', 'Stern']] as const,
  code: [2, 1, 3],
  open: 'Unter einem gefalteten Hemd liegt Pauls Hafenbild. „Für Lina. Findest du mich?“',
}
export const book = {
  text: '„Unter dem Glas fand ich drei Lesezeichen. Wer hat welches liegen lassen?“',
  entries: [['Nora', 'Mein Bruder hat mir vom Stricken einen Rest rote Wolle aufgehoben.'], ['Lina', 'Paul steckt immer seine Fahrkarte ins Buch. Ich nehme dafür die Zeichnung von unserem Hafen.']] as const,
  marks: [['Roter Faden', 'Nora'], ['Fahrkarte', 'Paul'], ['Hafenzeichnung', 'Lina']] as const,
  names: ['Lina', 'Nora', 'Paul'],
  open: 'Auf der Rückseite der Zeichnung: „Für Nora. Morgen zeige ich dir, wie man aus einer Fahrkarte ein Boot faltet. Paul sagt, ich darf seine nehmen.“ Lina',
}
export const scenes = [
  { id: 'salon', key: 'readers', title: 'Das Gästebuch', sub: '23:55 · Ein Rätsel im Salon' },
  { id: 'lichter', key: 'steamer', title: 'Lichter am Horizont', sub: '0:38 · Mit dem Fernglas nach einem Dampfer suchen' },
  { id: 'ruder', key: 'rowed', title: 'Im Rettungsboot', sub: '0:45 · Im Takt vom Schiff wegrudern' },
] as const
