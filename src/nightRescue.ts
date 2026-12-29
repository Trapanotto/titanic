import { clock, launches, Night } from './night.ts'

export function rescueStart(duration: number) {
  const game = new Night(duration, true)
  game.escort = 'waiting'
  game.letter = 'desk'
  game.remember('rescue')
  return { game, yaw: 0, pitch: -0.13, lantern: false }
}

export const rescueSteps = [
  ['Weste anlegen', 'jacket'],
  ['Claras Brief mitnehmen', 'letter'],
  ['Nachbarn warnen', 'bell'],
  ['Nora abholen', 'nora'],
  ['Nora zum Bruder bringen', 'reunion'],
  ['Brief übergeben', 'delivery'],
  ['Steuerbord einsteigen', 'starboard'],
] as const

export function rescueProgress(game: Night) {
  // The seven actions are sequential. Count only completed story beats.
  let count = 0
  for (const [, key] of rescueSteps) {
    if (!game.journal.some((entry) => entry.key === key)) break
    count++
  }
  return count
}

export function rescueClock(game: Night) {
  const boarded = game.journal.find((entry) => entry.key === 'starboard')
  const seconds = Math.max(0, Math.ceil((launches[1] - (boarded?.at ?? game.minutes)) * 60))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

export function rescueReport(game: Night, retry: () => void) {
  const report = document.createElement('section')
  report.id = 'rescueReport'
  const heading = document.createElement('b')
  heading.textContent = 'Letztes Boot · ' + rescueProgress(game) + ' / ' + rescueSteps.length
  const list = document.createElement('ol')
  for (const [text, key] of rescueSteps) {
    const done = game.journal.find((entry) => entry.key === key)
    const item = document.createElement('li')
    item.textContent = (done ? '✓ ' : '○ ') + text
    if (done) {
      item.className = 'complete'
      const stamp = document.createElement('time')
      stamp.textContent = clock(done.at) + ':' + String(Math.floor((done.at % 1) * 60)).padStart(2, '0')
      item.append(stamp)
    }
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
  if (game.ended) {
    const button = document.createElement('button')
    button.id = 'rescueRetry'
    button.textContent = 'Neu versuchen · 01:50'
    button.onclick = retry
    report.append(button)
  }
  return report
}
