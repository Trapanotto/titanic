import { missions, type MissionBook } from './missions.ts'

const series = [
  { title: 'Schiffsbetrieb', ids: ['wache', 'funk', 'heizer', 'post'], ink: '#873f32' },
  { title: 'Bordleben', ids: ['proviant', 'training', 'baeder', 'bruecke'], ink: '#14565b' },
  { title: 'Aufträge', ids: ['uhr', 'gepaeck', 'service', 'maschine'], ink: '#4c456e' },
]
export function collections(book: MissionBook) {
  return series.map((group) => {
    const list = group.ids.map((id) => missions.find((m) => m.id === id)!)
    const missing = list.filter((m) => !book.finished.has(m.id))
    return {
      ...group,
      list,
      count: list.length - missing.length,
      next: missing.find((m) => book.open.has(m.id)) ?? missing[0],
    }
  })
}

// All artwork and labels come from the local mission catalogue. The optional
// inscription is set separately with textContent and never stored.
function ticket(book: MissionBook, experiences: number, total: number) {
  const rows = collections(book)
    .map(({ title, list, count, ink }, row) => {
      const stamps = list
        .map(({ id, title, drawing }, i) => {
          const earned = book.finished.has(id)
          const color = earned ? ink : '#938977'
          return `<g transform="translate(${140 + i * 212} 0)" data-stamp="${id}" data-earned="${earned}">
        <g transform="rotate(${earned ? [-7, 6, -4, 8][i] : 0})" stroke="${color}" fill="none">
        <circle r="51" stroke-width="${earned ? 4 : 2}" ${earned ? '' : 'stroke-dasharray="6 6"'}/>
        ${earned ? '<circle r="44" stroke-width="1.8"/><path d="M-11 30l8 7 14-14" stroke-width="5"/>' : ''}
        <g transform="translate(-24 ${earned ? -30 : -24}) scale(1.5)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
        </g>
        <text y="81" font-size="21" font-weight="${earned ? 'bold' : 'normal'}">${title}</text>
      </g>`
        })
        .join('')
      return `<g transform="translate(0 ${350 + 202 * row})">
      <path stroke="#ad976d" d="M44 -89H278M642 -89H872"/>
      <text y="-82" x="458" fill="${ink}" font-family="sans-serif" font-size="19" font-weight="bold" letter-spacing="3">${title.toUpperCase()} · ${count}/${list.length}</text>
      ${stamps}</g>`
    })
    .join('')
  return `<svg id="pass-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 916 932" width="916" height="932" role="img" aria-label="Bordpass mit ${book.finished.size} von ${missions.length} Stempeln" font-family="Georgia,serif" fill="#193349" text-anchor="middle">
    <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#f9ebcc"/><stop offset=".55" stop-color="#fffae7"/><stop offset="1" stop-color="#e9d2a2"/></linearGradient></defs>
    <rect width="916" height="932" fill="url(#paper)"/>
    <rect x="15" y="15" width="886" height="902" fill="none" stroke="#193349" stroke-width="4"/>
    <rect x="23" y="23" width="870" height="886" fill="none" stroke="#9c7949" stroke-width="2"/>
    <g transform="translate(458 84)">
      <path d="M-198 0h396l-17 19h-360zM-149-12h293v12h-293zM-118-22h238v10h-238z"/>
      <path d="M-158 0v-46l58 31m254 15v-46l-58 31M-213 24h426" stroke="#193349" fill="none" stroke-width="2"/>
      ${[-96, -39, 18, 75].map((x) => `<g transform="translate(${x} -22) skewX(-10)"><rect x="0" y="-26" width="22" height="26" fill="#b16a36"/><rect x="0" y="-33" width="22" height="8"/></g>`).join('')}
      ${[-328, 328].map((x) => `<path transform="translate(${x} -8)" fill="#873f32" d="M0-27l7 19 21 1-17 13 6 21L0 14l-17 13 6-21-17-13 21-1z"/>`).join('')}
    </g>
    <text x="458" y="163" font-size="53" letter-spacing="6">R.M.S. TITANIC</text>
    <text x="458" y="221" font-size="36" font-style="italic" id="pass-name">Mein Bordpass</text>
    ${rows}
    <rect x="34" y="855" width="848" height="44" fill="#193349"/>
    <text x="458" y="885" font-family="sans-serif" font-size="20" letter-spacing="2" fill="#ffedca">${book.finished.size === missions.length ? 'ALLE STEMPEL GESAMMELT' : book.finished.size + ' / ' + missions.length + ' STEMPEL'}  ·  ${experiences} / ${total} ERLEBNISSE</text>
  </svg>`
}

export function passPanel(
  book: MissionBook,
  experiences: number,
  total: number,
  fromJournal: boolean,
  walk = false,
  activeMission?: string,
) {
  const groups = collections(book)
    .map(({ title, list, next, count }) => {
      const prompt = next ? (book.open.has(next.id) ? 'Fortsetzen' : 'Starten') + ' · ' + next.title : ''
      let action = '<b>Alle Stempel gesammelt</b>'
      if (next) {
        if (!fromJournal) action = `<button data-mission="${next.id}">${prompt} →</button>`
        else if (next.id === activeMission) action = '<b>Aktiv · ' + next.title + '</b>'
        else action = walk ? `<button data-pass-walk="${next.id}">Zu Fuß · ${next.title} →</button>` : ''
      }
      return `<div class="pass-group"><strong>${title} · ${count}/${list.length}</strong>
      <p>${list.map((m) => (book.finished.has(m.id) ? '✓&nbsp;' : '') + m.title).join(' · ')}</p>
      ${action}
    </div>`
    })
    .join('')
  return `<small>R.M.S. Titanic</small><h2 id="modalTitle">Mein Bordpass</h2>
    <div id="pass-layout"><div>${ticket(book, experiences, total)}
    <label for="inscription">Name auf dem Bild (optional)</label>
    <input id="inscription" type="text" maxlength="28" autocomplete="off" placeholder="Mein Bordpass">
    <button id="save-pass">Als PNG speichern</button><div role="status" id="pass-result"></div></div>
    <div><p>Für jede abgeschlossene Mission erhältst du einen Stempel. Die Erlebnisse im Reisetagebuch zählen zusätzlich.</p>
    ${groups}
    <button data-action="${fromJournal ? 'history' : 'missions'}">← ${fromJournal ? 'Reisetagebuch' : 'Alle Missionen'}</button></div></div>`
}

async function exportPass(art: SVGSVGElement) {
  const img = new Image()
  img.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(art))
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth * 2
  canvas.height = img.naturalHeight * 2
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error()
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  if (!blob) throw Error()
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'Titanic-Bordpass.png'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

export function mountPass(root: HTMLElement) {
  const art = root.querySelector<SVGSVGElement>('#pass-art')!
  const name = art.querySelector<SVGTextElement>('#pass-name')!
  const input = root.querySelector<HTMLInputElement>('#inscription')!
  const button = root.querySelector<HTMLButtonElement>('#save-pass')!
  const result = root.querySelector<HTMLElement>('#pass-result')!
  input.oninput = () => {
    name.textContent = input.value.trim() || 'Mein Bordpass'
    name.setAttribute('font-size', '36')
    const width = name.getComputedTextLength()
    if (width > 802) name.setAttribute('font-size', String((36 * 802) / width))
    result.textContent = ''
  }
  button.onclick = async () => {
    button.disabled = true
    try {
      await exportPass(art)
      result.textContent = 'Download gestartet'
    } catch {
      result.textContent = 'Der Bordpass konnte nicht gespeichert werden.'
    } finally {
      button.disabled = false
    }
  }
}
