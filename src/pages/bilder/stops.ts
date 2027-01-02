/** The five rooms. x and y: place of the clue in the picture in percent, see tools/pictures.mjs for the views. */
export type Duty = 'clock' | 'dining' | 'radio' | 'helm' | 'boat'
export interface Stop { id: string; deck: string; title: string; clue: string; x: number; y: number; story: string; duty: Duty; game: string; goal: string }
export const stops: Stop[] = [
  { id: 'stairs', deck: 'A-Deck', title: 'Große Freitreppe', clue: 'Tippe auf die Uhr über dem Treppenabsatz.', x: 50, y: 46.5, story: 'Über der Uhr wölbt sich die Glaskuppel. Sie lässt Tageslicht ins Treppenhaus fallen.', duty: 'clock', game: 'Uhrwerk', goal: '3 Uhrwerke einstellen' },
  { id: 'dining', deck: 'D-Deck', title: 'Speisesaal', clue: 'Finde die gefaltete Serviette vorn rechts auf dem Tisch.', x: 77.6, y: 62.4, story: 'Der Speisesaal der ersten Klasse erstreckt sich über die gesamte Schiffsbreite.', duty: 'dining', game: 'Tisch 7', goal: 'Beide Sitzrätsel lösen' },
  { id: 'wireless', deck: 'Bootsdeck', title: 'Funkraum', clue: 'Suche das Rufzeichen der Titanic an der Wand.', x: 33.5, y: 41.5, story: 'MGY ist das Rufzeichen der Titanic. Hier laufen auch die Eiswarnungen ein.', duty: 'radio', game: 'Funkdienst', goal: '3 Meldungen lesen' },
  { id: 'bridge', deck: 'Bootsdeck', title: 'Kommandobrücke', clue: 'Tippe auf die Nabe des Steuerrads.', x: 50, y: 60.5, story: 'Vorn stehen die Maschinentelegrafen. Mit ihnen geben die Offiziere Fahrtbefehle an den Maschinenraum weiter.', duty: 'helm', game: 'Ruderwache', goal: '4 Kurse steuern' },
  { id: 'boat', deck: 'Bootsdeck', title: 'An der Reling', clue: 'Wo ist das weiße Rettungsboot am rechten Bildrand?', x: 84, y: 58, story: 'Die gebogenen Davits tragen die Boote und helfen der Besatzung, sie zu Wasser zu lassen.', duty: 'boat', game: 'Bootswache', goal: '3 Boote absenken' },
]
