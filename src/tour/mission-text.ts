/** Titles, drawings and puzzles of version 1. */
export const puzzles = [
  {
    note: 'Messrs. Carter & Co.\n36 Broadway\nNew York, N.Y.',
    question: 'Die Adresse ist noch lesbar. In welches Fach gehört die Sendung?',
    options: ['Boston', 'New York', 'Chicago'],
    answer: 1,
    hint: 'Die letzte Zeile auf dem Umschlag nennt den Zielort.',
  },
  {
    note: 'Waage mit Schale   26 oz\nLeere Schale        4 oz',
    question: 'Wie viel wiegt die Sendung allein?',
    options: ['22 oz', '26 oz', '30 oz'],
    answer: 0,
    hint: 'Ziehe das Gewicht der leeren Schale vom Gesamtgewicht ab.',
  },
  {
    note: 'NEW YORK · 22 oz\nAn Carter & Co.',
    question: 'Welcher Eintrag im Paketbuch passt zu Zielort und Gewicht?',
    options: ['41 · Boston · 22 oz', '42 · New York · 26 oz', '43 · New York · 22 oz'],
    answer: 2,
    hint: 'Vergleiche beide Angaben. Auch in Boston gibt es ein Paket mit 22 oz.',
  },
  {
    note: 'Paket Nr. 43 · NEW YORK\nSack A   31–40\nSack B   41–50\nSack C   51–60',
    question: 'Der Postbeamte wartet am Kettenzug. Welchen Sack gibst du ihm?',
    options: ['Sack A', 'Sack B', 'Sack C'],
    answer: 1,
    hint: 'Die Nummer auf dem Paket muss im Nummernbereich des Sacks liegen.',
  },
]

export const orders = [
  { name: 'Obst', goods: 'Äpfel', target: 12, unit: 'Stück', sizes: [5, 8, 4, 6] },
  { name: 'Milch und Butter', goods: 'Milch', target: 9, unit: 'l', sizes: [2, 6, 3, 5] },
  { name: 'Käse', goods: 'Käse', target: 750, unit: 'g', sizes: [250, 300, 150, 200, 400] },
  { name: 'Mineralwasser', goods: 'Mineralwasser', target: 24, unit: 'Flaschen', sizes: [9, 6, 8, 4, 7, 12] },
]
export const about: Record<string, { title: string; deck: string; text: string; drawing: string }> = {
  post: { title: 'Postdienst', deck: 'G · Orlop', text: 'Sortiere eine Sendung für New York und bediene den Kettenzug.', drawing: '<rect x="3" y="7" width="26" height="18" rx="2"/><path d="m4 9 12 9L28 9M4 24l9-8m6 0 9 8"/>' },
  wache: { title: 'Brückenwache', deck: 'Bootsdeck', text: 'Übernimm das Ruder, lies die Karte und sende ein Lichtsignal.', drawing: '<circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="3"/><path d="M16 2v11m0 6v11M2 16h11m6 0h11M6 6l8 8m4 4 8 8m0-20-8 8m-4 4-8 8"/>' },
  funk: { title: 'Funkübung', deck: 'Bootsdeck', text: 'Entziffere zwei Rufzeichen und morse die Antwort der Titanic.', drawing: '<circle cx="16" cy="11" r="2"/><path d="M11 6a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M7 2a13 13 0 0 0 0 18M25 2a13 13 0 0 1 0 18M10 30l6-17 6 17M12 25h8"/>' },
  proviant: { title: 'Frühstücksdienst', deck: 'Orlopdeck', text: 'Packe im Vorratsraum den Wagen für die Frühstücksküche.', drawing: '<path d="M3 13h26l-4 14H7zM8 13l6-9m10 9-6-9M11 17l1 6m4-6v6m5-6-1 6"/>' },
  heizer: { title: 'Heizerrunde', deck: 'Kesselraum 3', text: 'Prüfe die Feuertüren an drei Feuerständen zwischen den Kesseln.', drawing: '<path d="M15 29C5 27 3 19 9 11q0 5 3 6c-1-7 6-8 4-15 7 5 8 11 7 15q3-1 3-6c6 12-2 18-9 18 6-4 2-8-1-12 1 5-7 6-1 12Z"/>' },
  baeder: { title: 'Bäderrunde', deck: 'F-Deck', text: 'Öffne den Trinkbrunnen und gehe vom Dampfbad zum Schwimmbecken.', drawing: '<path d="M9 22V7a3 3 0 0 1 6 0m3 15V7a3 3 0 0 1 6 0M9 11h9m-9 6h9M2 22q4-3 7 0t7 0 7 0 7 0M2 27q4-3 7 0t7 0 7 0 7 0"/>' },
  training: { title: 'Training', deck: 'Bootsdeck', text: 'Teste vier Turngeräte, vom Fahrrad bis zum mechanischen Pferd.', drawing: '<circle cx="8" cy="21" r="6"/><circle cx="24" cy="21" r="6"/><path d="M8 21l5-10 5 10H8m10 0 4-10h-9l-2-4m-3 0h6m10 14L21 6h5"/>' },
  bruecke: { title: 'Brückenrundgang', deck: 'Bootsdeck · A', text: 'Folge dem Weg durch die Offiziersräume bis zur Großen Freitreppe.', drawing: '<circle cx="16" cy="16" r="13"/><path d="m23 9-4 10-10 4 4-10zM13 13l6 6M16 3v3m0 20v3M3 16h3m20 0h3"/>' },
}
