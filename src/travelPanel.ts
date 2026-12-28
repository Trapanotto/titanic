import {
  cleanName,
  dates,
  logEntries,
  roles,
  scene,
  titles,
  TravelRoute,
  type Travels,
  type Role,
  type RecordOfTravel,
} from './travel.ts'

// The pier is a fictional illustrated prologue. No additional network requests.
const quay = `<svg class="quay" viewBox="0 0 640 134" role="img" aria-label="Die Titanic am Kai in Southampton">
<defs><linearGradient id="april" x2="0" y2="1"><stop stop-color="#7dabb3"/><stop offset="1" stop-color="#f7ddb0"/></linearGradient></defs>
<path fill="url(#april)" d="M0 0h640v134H0z"/><circle cx="507" cy="41" r="23" fill="#ffebc5"/>
<path fill="#65878a" d="M0 54l43-19 40 19v44h463V62l48-14 46 14v56H0z"/>
<g stroke="#3a4248" stroke-width="2" fill="none"><path d="M105 93V15l-27 68m27-61L215 61M512 91V13l52 71m-52-62L406 60"/><path d="M105 19Q314 51 512 16" stroke-width=".8"/></g>
${[174, 250, 326, 402].map((x) => `<g transform="translate(${x} 27) skewX(-8)"><path fill="#bc743e" d="M0 9h23v30H0z"/><path fill="#23323a" d="M0 0h23v10H0z"/></g>`).join('')}
<path fill="#fff0d9" d="M85 82V70h65V54h30v5h284v10h49v15z"/>
<path stroke="#304256" stroke-width="4" stroke-dasharray="5 4" d="M160 65h293M94 76h414"/>
<path fill="#142739" d="M49 78l86 4h350l96-9-19 38H85Q62 107 49 78"/><path stroke="#decba0" stroke-dasharray="2 7" stroke-width="3" d="M71 89h491M94 99h439"/>
<path stroke="#a45339" stroke-width="4" d="M81 110h481"/><path fill="#2c5361" d="M0 112h640v22H0z"/><path stroke="#fae7c5" stroke-dasharray="18 10 46 9" opacity=".6" d="M66 118h451m-100 8h212"/>
<path fill="#112632" d="M0 106h180v8H0zM23 98h8v36h-8zm131 0h8v36h-8z"/><path stroke="#273643" stroke-width="5" d="M167 108l65-23"/>
</svg>`
function ticket(r: Role, entry: RecordOfTravel) {
  const name = entry.name.replaceAll('&', '&amp;')
  return `<div class="travel-ticket">
 <div><small>WHITE STAR LINE · R.M.S. TITANIC</small><strong>${name}</strong>
 <span>${r.title} · ${r.trade}</span><br>Southampton → New York</div>
 <div><small>${r.id === 'crew' ? 'Quartier' : 'Kabine'}</small><strong>${r.cabin}</strong>№ ${r.ticket}</div>
 </div><button class="download-card" data-trip="download" data-owner="${r.id}">Bordkarte als PNG speichern ↓</button>`
}
export async function downloadCard(button: HTMLButtonElement) {
  const r = roles.find((role) => role.id === button.dataset.owner)!
  const name = button.closest('.journey')!.querySelector('.travel-ticket strong')!.textContent!
  const card = document.createElement('canvas')
  card.width = 1440
  card.height = 600
  const pen = card.getContext('2d')!
  pen.fillStyle = '#f6e7c9'
  pen.fillRect(0, 0, 1440, 600)
  pen.strokeStyle = '#8a6336'
  pen.lineWidth = 4
  pen.strokeRect(21, 21, 1398, 558)
  pen.strokeRect(31, 31, 1378, 538)
  pen.setLineDash([10, 9])
  pen.beginPath()
  pen.moveTo(989, 31)
  pen.lineTo(989, 569)
  pen.stroke()
  pen.setLineDash([])
  pen.fillStyle = '#823d32'
  pen.font = 'bold 32px Georgia'
  pen.fillText('WHITE STAR LINE     ✦     R.M.S. TITANIC', 82, 114)
  pen.fillStyle = '#152f43'
  pen.font = 'bold 76px Georgia'
  pen.fillText(name, 82, 252, 840)
  pen.font = '42px Georgia'
  pen.fillText(r.title + ' · ' + r.trade, 82, 323)
  pen.fillText('Southampton  →  New York', 82, 434)
  pen.font = '30px Georgia'
  pen.fillText('10. April 1912    ·    Fiktive Reise', 82, 500)
  pen.textAlign = 'center'
  pen.fillText(r.id === 'crew' ? 'QUARTIER' : 'KABINE', 1200, 188)
  pen.font = 'bold 94px Georgia'
  pen.fillText(r.cabin, 1200, 316, 345)
  pen.font = '35px Georgia'
  pen.fillText('№ ' + r.ticket, 1200, 419)
  const blob = await new Promise<Blob | null>((resolve) => card.toBlob(resolve, 'image/png'))
  if (!blob) {
    button.textContent = 'Speichern fehlgeschlagen'
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Titanic-Bordkarte-' + r.id + '.png'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
function log(role: Role, entry: RecordOfTravel) {
  return `<ol class="travel-log">${logEntries(role, entry.choices)
    .map((v, i) => `<li><b>${titles[i]}</b> · ${v}</li>`)
    .join('')}</ol>`
}
const button = (key: string, label: string, primary = false) =>
  `<button type="button" data-trip="${key}" ${primary ? 'class="gilt"' : ''}>${label}</button>`
export function travelJournal(route: TravelRoute) {
  return `<details class="journey"><summary>Meine Reise · ${titles[route.entry.choices.length]}</summary>${ticket(route.role, route.entry)}${log(route.role, route.entry)}${button('jump', 'Direkt zum Kapitelziel →')}</details>`
}
type Hooks = {
  show: (html: string) => void
  leave: () => void
  save: () => void
  enter: (route: TravelRoute, walk: boolean) => void
  finish: (next?: TravelRoute) => void
  home: () => void
}
export function travelDesk(book: Travels, hooks: Hooks) {
  let role: Role = roles[0]
  let entry: RecordOfTravel
  let replacing = false
  function show(top: string, title: string, body: string) {
    hooks.show(
      `<section class="journey"><small>${top}</small><h2 id="modalTitle">${title}</h2>${body}</section>`,
    )
  }
  function menu() {
    show(
      'R.M.S. Titanic · Acht Kapitel',
      'Meine Reise',
      quay +
        '<p>Vier fiktive Lebenswege. Wähle eine Rolle. Jede Reise wird getrennt gespeichert.</p><div class="roles">' +
        roles
          .map((r) => {
            const saved = book[r.id]
            return button(
              'role-' + r.id,
              `<small>${r.title} · ${r.cabin}</small><strong>${r.trade}</strong><span>${saved ? (saved.choices.length === 7 ? 'Zum Epilog' : 'Kapitel ' + (saved.choices.length + 1) + ' / 8') : r.name + ' →'}</span>`,
            )
          })
          .join('') +
        '</div>',
    )
  }
  function start(reset = false) {
    replacing = reset
    show(
      '10. April 1912 · Southampton',
      role.trade,
      quay +
        `<p>${role.purpose}</p><label for="traveller">Name auf der Bordkarte</label><input id="traveller" maxlength="28" autocomplete="off" value="${role.name}">` +
        (reset ? '<p>Die neue Reise ersetzt nur den bisherigen Verlauf dieser Rolle.</p>' : '') +
        button(
          'issue',
          reset ? 'Bisherige Reise ersetzen und Karte ausstellen' : 'Bordkarte ausstellen',
          true,
        ) +
        button('menu', 'Andere Rolle wählen'),
    )
  }
  function chapter() {
    const n = entry.choices.length
    if (!n) {
      show(
        'Kapitel 1 · ' + dates[0],
        'Am Kai',
        quay +
          ticket(role, entry) +
          '<p>Der Kontrolleur hebt die Hand. „Ihre Papiere, bitte.“ Hinter ihm führt der Steg an Bord.</p>' +
          button('check', 'Bordkarte vorzeigen', true) +
          button('reset', 'Karte neu ausstellen') +
          button('menu', 'Zur Rollenwahl'),
      )
      return
    }
    if (n === 7) {
      const a = entry.choices
      show(
        'Kapitel 8 · ' + dates[7],
        'Was bleibt',
        ticket(role, entry) +
          `<p>${a[6] ? 'Du gibst die Namen weiter. Als der Wind eine Stimme verschluckt, wiederholt ' + role.friend + ' den letzten Namen.' : 'Du bleibst bei den Wartenden. ' + role.friend + ' beginnt leise von der Begegnung am Kai zu erzählen.'} ${a[0] ? 'In deiner Tasche liegt das kleine Heft.' : 'Das Familienfoto steckt unter deiner Weste.'}</p>
 <p>Hier endet deine fiktive Geschichte. Die Titanic sank am 15. April 1912 gegen 2.20 Uhr. Rund 1.500 Menschen verloren ihr Leben. Der Ausgang für deine Figur bleibt offen.</p>` +
          log(role, entry) +
          button('home', 'Zum Hauptmenü', true) +
          button('menu', 'Weitere Reisen') +
          button('reset', 'Diese Rolle neu beginnen'),
      )
      return
    }
    const target = new TravelRoute(role, entry).point
    show(
      'Kapitel ' + (n + 1) + ' / 8 · ' + dates[n],
      titles[n],
      ticket(role, entry) +
        `<p class="next-stop">Nächster Halt · <b>${target.label}</b></p><p>${n === 1 ? 'Deine Bordkarte ist abgestempelt. Suche dein Quartier. ' : n === 5 ? 'Spät am Abend kehrst du in dein Quartier zurück. ' : n === 6 ? 'Die Rettungsweste sitzt. Jetzt geht es nach oben. ' : ''}Am Ziel drückst du R oder tippst auf die goldene Aktion.</p>` +
        button('direct', 'Direkt zum Ziel →', true) +
        button(
          'walk',
          n === 1
            ? role.id === 'crew'
              ? 'Im Vorschiff suchen'
              : 'Vom Gang aus suchen'
            : 'Zu Fuß mit Wegweiser',
        ) +
        '<details><summary>Bisherige Entscheidungen</summary>' +
        log(role, entry) +
        '</details>' +
        button('reset', 'Diese Rolle neu beginnen') +
        button('menu', 'Zur Rollenwahl'),
    )
  }
  function converse() {
    const n = entry.choices.length
    const { speaker, line, answers } = scene(role, entry.choices)
    show(
      'Kapitel ' + (n + 1) + ' / 8 · ' + titles[n],
      speaker,
      (n === 0 ? '<p class="checked">✓ Bordkarte geprüft · Truhe für ' + role.cabin + ' abgegeben</p>' : '') +
        `<p class="dialogue">${line}</p>` +
        answers.map((answer, i) => button('choose-' + i, answer)).join(''),
    )
  }
  function meet(route: TravelRoute) {
    role = route.role
    entry = route.entry
    converse()
  }
  function handle(key: string) {
    const selected = roles.find((r) => key === 'role-' + r.id)
    if (selected) {
      role = selected
      const saved = book[role.id]
      if (saved) {
        entry = saved
        chapter()
      } else start()
    } else if (key === 'menu') {
      hooks.leave()
      menu()
    } else if (key === 'reset') start(true)
    else if (key === 'issue') {
      if (book[role.id] && !replacing) return
      const name = cleanName(document.querySelector<HTMLInputElement>('#traveller')!.value) || role.name
      hooks.leave()
      book[role.id] = entry = { name, choices: [] }
      hooks.save()
      chapter()
    } else if (key === 'check') converse()
    else if (key === 'direct' || key === 'walk') hooks.enter(new TravelRoute(role, entry), key === 'walk')
    else if (key === 'home') hooks.home()
    else if (key === 'choose-0' || key === 'choose-1') {
      entry = { name: entry.name, choices: [...entry.choices, key === 'choose-0' ? 0 : 1] }
      book[role.id] = entry
      hooks.finish(entry.choices.length < 7 ? new TravelRoute(role, entry) : undefined)
      hooks.save()
      chapter()
    }
  }
  return { menu, meet, handle }
}
