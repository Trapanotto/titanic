import { launches, Night } from './night.ts'

export function rescueStart(duration: number) {
  const game = new Night(duration, true)
  game.escort = 'waiting'
  game.letter = 'desk'
  game.remember('rescue')
  return { game, yaw: 0, pitch: -0.13, lantern: false }
}

export function rescueSteps(game: Night) {
  return [
    ['Weste anlegen', game.jacket],
    ['Claras Brief mitnehmen', game.letter === 'carried' || game.letter === 'delivered'],
    ['Nachbarn warnen', game.bell],
    ['Nora abholen', game.escort === 'together' || game.escort === 'reunited'],
    ['Nora zum Bruder bringen', game.escort === 'reunited'],
    ['Brief übergeben', game.letter === 'delivered'],
    ['Steuerbord einsteigen', game.aboard === 1],
  ] as const
}

export function rescueClock(game: Night) {
  const boarded = game.journal.find((entry) => entry.key === 'starboard')
  const seconds = Math.max(0, Math.ceil((launches[1] - (boarded?.at ?? game.minutes)) * 60))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

export function rescueReport(game: Night) {
  const report = document.createElement('section')
  report.id = 'rescueReport'
  const steps = rescueSteps(game)
  const heading = document.createElement('b')
  heading.textContent = 'Letztes Boot · ' + steps.filter(([, done]) => done).length + ' / ' + steps.length
  const list = document.createElement('ol')
  for (const [text, done] of steps) {
    const item = document.createElement('li')
    item.textContent = (done ? '✓ ' : '○ ') + text
    if (done) item.className = 'complete'
    list.append(item)
  }
  const status = document.createElement('p')
  status.textContent =
    game.aboard === 1
      ? 'Geschafft · Beim Einsteigen blieben ' + rescueClock(game) + ' Minuten Bordzeit.'
      : game.ended
        ? 'Versuche es noch einmal über „Früheren Abschnitt spielen“.'
        : 'Noch ' + rescueClock(game) + ' Minuten Bordzeit bis zur Abfahrt.'
  report.append(heading, list, status)
  return report
}
