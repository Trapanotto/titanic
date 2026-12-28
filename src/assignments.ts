import { Navigator, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'

function task(
  name: string,
  action: string,
  prompt: string,
  options: string[],
  answer: number,
  hint: string,
  note: string,
) {
  const point = tourStops.find((p) => p.name === name)!
  return { point, action, prompt, options, answer, hint, note }
}
// These stories and the instrument readings are fictional. Notes are derived
// from solved stages so a resumed round always contains the necessary clues.
export const stories = {
  uhr: {
    title: 'Verlorene Taschenuhr',
    deck: 'C · A',
    description: 'Befrage den Zahlmeister und folge einer Spur aus blauer Tinte bis in den Lesesalon.',
    drawing: '<circle cx="16" cy="19" r="11"/><path d="M16 11v8l6 3M16 8V3m-4 0h8"/>',
    steps: [
      task(
        'Auskunftsschalter',
        'Zahlmeister befragen',
        '„Die Dame hatte blaue Tinte am Finger. Sie hat noch vor dem Tee den letzten Brief nach Hause geschrieben.“ Wo suchst du zuerst?',
        ['Am Spieltisch', 'Am Sekretär', 'In der Küche'],
        1,
        'Wo liegen Feder und Briefpapier bereit?',
        'Der Zahlmeister erinnert sich an einen Brief in blauer Tinte.',
      ),
      task(
        'Sekretär',
        'Löschblatt wenden',
        'Auf dem Löschblatt steht in Spiegelschrift „NAMOR“. Was nahm die Reisende zum Tee mit?',
        ['Einen Roman', 'Eine Rose', 'Ein Monokel'],
        0,
        'Lies von rechts nach links.',
        'Auf dem Löschblatt steht ROMAN. Die Spur führt zur Bücherwand.',
      ),
      task(
        'Gebogene Bücherwand',
        'Roman aufschlagen',
        'Im Buch liegt eine Kette. „Die Uhr habe ich beim Auflegen der Scheite gefunden“, flüstert der Steward. Wo?',
        ['Am Leuchter', 'An der Treppe', 'Am Kamin'],
        2,
        'Die Scheite sind Brennholz.',
        'Der Steward fand die Uhr beim Nachlegen von Holz.',
      ),
      task(
        'Marmorkamin',
        'Gravur untersuchen',
        'Unter dem Deckel steht „E. V.“. Der Zahlmeister hat drei Verlustanzeigen geschickt. Wem übergibst du die Uhr?',
        ['Emma Voigt', 'Edith Wagner', 'Elise Hart'],
        0,
        'Beide Anfangsbuchstaben müssen stimmen.',
        'Emma Voigt schließt die Kette wieder an ihrer Uhr.',
      ),
    ],
  },
  gepaeck: {
    title: 'Gepäckdienst',
    deck: 'Vorschiff',
    description: 'Vergleiche Gepäckmarken und bringe zwei Koffer in die richtigen Kabinen.',
    drawing: '<rect x="3" y="9" width="26" height="19" rx="3"/><path d="M11 9V5h10v4M9 9v19M23 9v19"/>',
    steps: [
      task(
        'Reisetruhen',
        'Gepäckmarken prüfen',
        'Auf dem Laufzettel steht „Familie Kern · vier Kojen · Marke 27“. Welcher Koffer kommt zuerst mit?',
        ['Rot · 72', 'Grün · 27', 'Blau · 47'],
        1,
        'Die Nummer ist zweistellig.',
        'Grüner Koffer, Marke 27, Familie Kern.',
      ),
      task(
        'Vierbettkabine',
        'Koffer zustellen',
        'Zwei Reisende zeigen ihre Abschnitte. Wer darf den grünen Koffer annehmen?',
        ['Frau Kern · 72', 'Herr Klein · 27', 'Herr Kern · 27'],
        2,
        'Vergleiche Name und Marke mit deinem Laufzettel.',
        'Marke 27 ist zugestellt. Sechs Reisende warten noch auf die blaue Truhe.',
      ),
      task(
        'Reisetruhen',
        'Zweite Truhe abholen',
        'Die zweite Gruppe braucht sechs Kojen. Welches Stück fehlt ihr?',
        ['Blau · 47', 'Rot · 72', 'Grün · 27'],
        0,
        'Lies die letzte Notiz.',
        'Blaue Truhe, Marke 47, für die Sechsbettkabine.',
      ),
      task(
        'Sechsbettkabine',
        'Empfang quittieren',
        'Der Abschnitt trägt die 47. Was trägst du ins Buch ein?',
        ['Vier Kojen · 47', 'Sechs Kojen · 47', 'Sechs Kojen · 74'],
        1,
        'Vergleiche Koje und Nummer.',
        'Beide Gepäckstücke sind quittiert.',
      ),
    ],
  },
  service: {
    title: 'Abendservice',
    deck: 'B · Restaurant',
    description: 'Nimm eine Bestellung auf, stelle das Tablett zusammen und serviere am Tisch.',
    drawing: '<path d="M2 24h28M5 21a11 11 0 0 1 22 0ZM16 10V6m-3 0h6"/>',
    steps: [
      task(
        'Tisch für zwei',
        'Bestellung aufnehmen',
        '„Für uns beide die Suppe, bitte. Mein Mann möchte Tee, ich nur Wasser.“ Was geht an die Küche?',
        ['Eine Suppe', 'Zwei Suppen', 'Zweimal Tee'],
        1,
        'Beide essen dasselbe.',
        'Zwei Suppen, einmal Tee und einmal Wasser.',
      ),
      task(
        'Küche des Restaurants',
        'Speisen übernehmen',
        'Die Küche reicht drei Tabletts heraus. Welches gehört dir?',
        ['Zwei Suppentassen', 'Eine Suppe und Brot', 'Zwei Teller Fisch'],
        0,
        'Prüfe die Bestellung in den Notizen.',
        'Beide Suppen stehen auf dem Tablett. Die Dame sitzt am Fenster.',
      ),
      task(
        'Anrichte des Restaurants',
        'Getränke ergänzen',
        'Was fehlt auf deinem Tablett?',
        ['Tablett übernehmen'],
        0,
        'Wähle beide Getränke aus. Tippe erneut, um ein Getränk zurückzustellen.',
        'Tee für den Herrn, Wasser für die Dame.',
      ),
      task(
        'Tisch für zwei',
        'Getränke servieren',
        'Welches Getränk stellst du an den Fensterplatz?',
        ['Wasser', 'Tee', 'Kaffee'],
        0,
        'Vergleiche Sitzplatz und Getränk.',
        'Die Gäste bedanken sich. Der Tisch ist versorgt.',
      ),
    ],
  },
  maschine: {
    title: 'Maschinenwache',
    deck: 'Maschinenraum',
    description: 'Lies den Umdrehungszähler ab und gleiche die Fahrt im Übungsbetrieb an.',
    drawing: '<circle cx="16" cy="16" r="13"/><path d="M6 20a11 11 0 0 1 20 0M16 20l6-9M11 24h10"/>',
    steps: [
      task(
        'Manöverstand',
        'Auftrag ablesen',
        'Übungsfahrt. Die Brücke bestellt 72 Umdrehungen pro Minute. Wie viele Umdrehungen erwartest du in 15 Sekunden?',
        ['12', '24', '18'],
        2,
        '15 Sekunden sind eine Viertelminute.',
        'Sollwert 72 U/min, also 18 in 15 Sekunden.',
      ),
      task(
        'Kurbeltrieb',
        'Zähler auswerten',
        'Der Zähler springt in 15 Sekunden von 318 auf 334. Wie schnell dreht die Welle?',
        ['64 U/min', '68 U/min', '76 U/min'],
        0,
        'Bilde die Differenz und multipliziere mit vier.',
        'Gemessen wurden 64 U/min. Ein Schritt am Übungsregler entspricht 4 U/min.',
      ),
      task(
        'Manöverstand',
        'Übungsregler einstellen',
        'Bringe die gemessene Drehzahl auf den Sollwert.',
        ['Regler übernehmen'],
        0,
        'Stelle die Drehzahl auf den Wert aus dem Auftrag ein.',
        'Die Anzeige steht wieder auf 72 U/min.',
      ),
    ],
  },
}
type Story = keyof typeof stories
export class Assignment extends Navigator {
  readonly story: Story
  readonly index: number
  constructor(story: Story, index = 0) {
    const steps = stories[story].steps
    const { point } = steps[index]
    super(point.goal, { ...point, label: `${index + 1}/${steps.length} · ${point.name}` })
    this.story = story
    this.index = index
  }
  get task() {
    return stories[this.story].steps[this.index]
  }
  override reached() {
    return false
  }
  station(id: string, p: Position & { yaw: number }, tier: number) {
    const { point, action } = this.task
    if (id !== point.id || tier !== point.tier || Math.hypot(point.x - p.x, point.z - p.z) > 0.8) return
    const ready = Math.cos(point.yaw - p.yaw) > 0.55
    return {
      ready,
      label: ready ? action : 'Zum Ziel drehen',
      distance: 0,
      toward: { x: p.x - Math.sin(point.yaw), z: p.z - Math.cos(point.yaw) },
    }
  }
  following(): Assignment | undefined {
    if (this.index + 1 < stories[this.story].steps.length)
      return new (assignments.find((m) => m.id === this.story)!.route)(this.index + 1)
  }
}
export const assignments = (Object.keys(stories) as Story[]).map((id) => {
  const story = stories[id]
  return {
    ...story,
    id,
    count: story.steps.length,
    start: story.steps[0].point,
    route: class extends Assignment {
      constructor(index = 0) {
        super(id, index)
      }
    },
  }
})
export function assignmentPanel(round: Assignment) {
  const { title, steps } = stories[round.story],
    { action, prompt, options } = round.task
  const regulator = round.story === 'maschine' && round.index === 2
  const drinks = round.story === 'service' && round.index === 2
  const control = regulator
    ? `<div class="instrument"><output id="rpm" aria-live="polite">64 U/min</output><meter min="48" max="88" optimum="72" low="71" high="73" value="64" aria-label="Drehzahl"></meter><div><button data-step="-4">− 4</button><button data-step="4">+ 4</button></div></div>`
    : drinks
      ? `<div class="tray">${['Kaffee', 'Tee', 'Wasser', 'Milch'].map((d) => `<button data-drink="${d}" aria-pressed="false">${d}</button>`).join('')}</div>`
      : ''

  return `<small>${title} · ${round.index + 1} / ${steps.length}</small><h2 id="modalTitle">${action}</h2>
 <section class="ship-story">${
   round.index
     ? `<details><summary>Meine Notizen · ${round.index}</summary>${steps
         .slice(0, round.index)
         .map((s) => '<p>' + s.note + '</p>')
         .join('')}</details>`
     : ''
 }
 <p>${prompt}</p>${control}${options.map((o, i) => `<button data-answer="${i}" ${control ? 'disabled' : ''}>${o}</button>`).join('')}<p role="status" id="clue">${control ? round.task.hint : ''}</p></section>`
}

export function operate(root: HTMLElement, button: HTMLButtonElement) {
  const submit = root.querySelector<HTMLButtonElement>('[data-answer]')!
  if (button.dataset.step) {
    const dial = root.querySelector('meter')!
    dial.value += Number(button.dataset.step)
    root.querySelector('output')!.textContent = dial.value + ' U/min'
    submit.disabled = dial.value !== dial.optimum
  } else if (button.dataset.drink) {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
    const tray = new Set(
      Array.from(
        root.querySelectorAll<HTMLButtonElement>('[data-drink][aria-pressed=true]'),
        (b) => b.dataset.drink,
      ),
    )
    submit.disabled = tray.size !== 2 || !tray.has('Tee') || !tray.has('Wasser')
  } else return false
  root.querySelector('#clue')!.textContent = submit.disabled ? 'Prüfe deine Notizen.' : 'Bereit zur Übergabe.'
  return true
}
