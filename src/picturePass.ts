import { setupTransfer } from './pictureTransfer.ts'
import { passSouvenir } from './passSouvenir.ts'
const activities = [
  ['clock', 'Uhrwerk', '3 Uhrwerke einstellen'],
  ['dining', 'Tisch 7', 'Beide Sitzrätsel lösen'],
  ['radio', 'Funkdienst', '3 Meldungen lesen'],
  ['helm', 'Ruderwache', '4 Kurse steuern'],
  ['boat', 'Bootswache', '3 Boote absenken'],
] as const
type Activity = (typeof activities)[number][0]
const storageKey = 'titanic.picturePass.v1'

export function picturePass(visit: (index: number) => void, found: Set<number>, refresh: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#pass')!
  const open = document.getElementById('passOpen')!
  const save = panel.querySelector<HTMLButtonElement>('#passSave')!
  const stamps = new Set<Activity>()
  save.onclick = () => {
    if (stamps.size !== activities.length) return
    try {
      const sheet = passSouvenir(activities.map(([, title]) => title))
      const link = document.createElement('a')
      link.download = 'Titanic-Bordpass.png'
      link.href = sheet.toDataURL('image/png')
      link.click()
    } catch {
      document.getElementById('passStatus')!.textContent =
        'Bild konnte nicht erstellt werden. Deine Stempel bleiben erhalten.'
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) for (const [id] of activities) if (saved.includes(id)) stamps.add(id)
  } catch {
    // A blocked storage area must not prevent collecting stamps on this page.
  }
  const rows = activities.map(([id, title, goal], index) => {
    const button = document.createElement('button')
    button.innerHTML = `<span class="seal"></span><span><strong>${title}</strong><br>${goal}</span><span aria-hidden="true">›</span>`
    button.onclick = () => {
      panel.close()
      visit(index)
      const play = document.getElementById(id + 'Open')!
      play.focus()
      play.click()
    }
    document.getElementById('offlineWalk')!.before(button)
    return button
  })
  function draw() {
    save.hidden = stamps.size !== activities.length
    document.getElementById('passLabel')!.textContent = 'Bordpass · ' + stamps.size + '/5'
    document.getElementById('passStatus')!.textContent =
      stamps.size === activities.length
        ? 'Alle fünf Dienste geschafft!'
        : 'Wähle einen Dienst und sammle seinen Stempel.'
    activities.forEach(([id, title], i) => {
      const done = stamps.has(id)
      const seal = rows[i].querySelector<HTMLElement>('.seal')!
      seal.textContent = done ? '✓' : String(i + 1)
      seal.setAttribute('aria-label', done ? 'Gestempelt' : 'Offen')
      rows[i].classList.toggle('earned', done)
      document.getElementById(id + 'Open')!.classList.toggle('stamped', done)
      rows[i].title = title + (done ? ' · Gestempelt' : ' · Offen')
    })
  }
  open.onclick = () => panel.showModal()
  document.getElementById('passClose')!.onclick = () => panel.close()
  draw()
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...stamps]))
    } catch {
      // In-memory collection remains available.
    }
    draw()
  }
  setupTransfer(
    () => activities.map(([id], i) => Number(found.has(i)) + 2 * Number(stamps.has(id))),
    (values) => {
      values.forEach((value, i) => {
        if (value & 1) found.add(i)
        if (value & 2) stamps.add(activities[i][0])
      })
      persist()
      refresh()
    },
  )
  return (id: Activity) => {
    if (stamps.has(id)) return
    stamps.add(id)
    persist()
  }
}
