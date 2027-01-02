/** Boarding pass with one stamp per mission; artwork of version 1. */
import { missions } from './missions.ts'
import { download } from './store.ts'

export const series = [
  { title: 'Schiffsbetrieb', ids: ['wache', 'funk', 'heizer', 'post'], ink: '#873f32' },
  { title: 'Bordleben', ids: ['proviant', 'training', 'baeder', 'bruecke'], ink: '#14565b' },
  { title: 'Aufträge', ids: ['uhr', 'gepaeck', 'service', 'maschine'], ink: '#4c456e' },
]
// All artwork and labels come from the local mission catalogue. The optional
// inscription is set separately with textContent and never stored.
export function ticket(finished: ReadonlySet<string>, experiences: number, total: number) {
  const rows = series.map(g => { const list = g.ids.map(id => missions.find(m => m.id === id)!); return { ...g, list, count: list.filter(m => finished.has(m.id)).length } })
    .map(({ title, list, count, ink }, row) => {
      const stamps = list
        .map(({ id, title, drawing }, i) => {
          const earned = finished.has(id)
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
  return `<svg id="pass-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 916 932" width="916" height="932" role="img" aria-label="Bordpass mit ${finished.size} von ${missions.length} Stempeln" font-family="Georgia,serif" fill="#193349" text-anchor="middle">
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
    <text x="458" y="885" font-family="sans-serif" font-size="20" letter-spacing="2" fill="#ffedca">${finished.size === missions.length ? 'ALLE STEMPEL GESAMMELT' : finished.size + ' / ' + missions.length + ' STEMPEL'}  ·  ${experiences} / ${total} ERLEBNISSE</text>
  </svg>`
}


export async function savePass(art: SVGSVGElement) {
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(art))
  await img.decode()
  const c = document.createElement('canvas')
  c.width = 1832; c.height = 1864
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>(done => c.toBlob(done, 'image/png'))
  if (blob) download('Titanic-Bordpass.png', blob)
}
