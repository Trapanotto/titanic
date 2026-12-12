import { cutaway, exitAt, encounter } from './encounters.ts'
import { initIcons, icon } from './icons.ts'
import { decks, places, place, adjacent } from './catalog.ts'
import { duration } from './sequence.ts'
import { audio, init } from './voyage.ts'

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as E
const canvas = $<HTMLCanvasElement>('world'),
  dialog = document.querySelector('dialog')!,
  scrub = $<HTMLInputElement>('scrub')
const controls = { high: true, night: false, haze: 0, sensitivity: 1 }
const qa = import.meta.env.DEV && new URLSearchParams(location.search).has('test')
let world: Awaited<ReturnType<typeof init>> | undefined
let active = '',
  previous = 'boat',
  loading = false,
  menuDeck = 0,
  toast = 0,
  tip = 0,
  filmButtons = 0
const onTour = () => active !== '' && active !== 'film'
initIcons()
const actionButtons = (action: string, symbol: string, label: string) => {
  document.querySelectorAll<HTMLButtonElement>('[data-action="' + action + '"]').forEach((b) => {
    b.innerHTML = icon(symbol)
    b.title = label
    b.ariaLabel = label
  })
}
function apply() {
  if (world) {
    Object.assign(world.state, controls)
    world.resize()
  }
  actionButtons('day', controls.night ? 'sun' : 'moon', controls.night ? 'Zum Tag (N)' : 'Zur Nacht (N)')
  actionButtons(
    'sound',
    audio.enabled ? 'volume' : 'mute',
    audio.enabled ? 'Ton ausschalten' : 'Ton einschalten',
  )
}
function notice(msg: string) {
  $('status').textContent = msg
  $('status').classList.add('show')
  clearTimeout(toast)
  toast = window.setTimeout(() => $('status').classList.remove('show'), 3100)
}
function visibility() {
  $('home').hidden = !!active
  $('hud').hidden = !onTour()
  $('cinema').hidden = active !== 'film'
  $('end').hidden = true
  $('fade').style.opacity = '0'
  $('world').style.visibility = active ? 'visible' : 'hidden'
  clearTimeout(filmButtons)
  $('cinema').classList.remove('show')
  $('tip').classList.remove('show')
  $('meet').hidden = true
  $('status').classList.remove('show')
  if (active !== 'film') canvas.style.cursor = ''
}
function back(end = false) {
  dialog.close()
  active = ''
  if (world) {
    world.state.id = ''
    world.state.keys.clear()
    world.state.paused = false
  }
  visibility()
  if (end) {
    $('home').hidden = true
    $('end').hidden = false
  }
}
function showPanel(key: string, html: string) {
  dialog.classList.toggle('plan', key === 'map')
  $('inner').innerHTML = html
  if (!dialog.open) dialog.showModal()
  if (world) {
    world.state.keys.clear()
    world.state.paused = true
  }
}
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    if (world && active !== 'film') world.state.paused = false
  }
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
})
const heading = (s: string, h: string) => '<small>' + s + '</small><h2 id="modalTitle">' + h + '</h2>'
function map() {
  const nav = decks
    .map(
      (d, i) =>
        '<button data-deck="' + i + '" class="' + (menuDeck === i ? 'active' : '') + '">' + d + '</button>',
    )
    .join('')
  const list = places
    .filter((p) => p.deck === menuDeck)
    .map(
      (p) =>
        '<button data-place="' +
        p.id +
        '" class="' +
        (p.id === active ? 'current' : '') +
        '">' +
        p.title +
        icon('right') +
        '</button>',
    )
    .join('')
  showPanel(
    'map',
    heading('Deckplan · 10 Ebenen', decks[menuDeck]) +
      cutaway(menuDeck) +
      '<div class="chart"><nav>' +
      nav +
      '</nav><div class="list">' +
      list +
      '</div></div><button class="inline" data-action="orbit">' +
      icon('orbit') +
      'Schiff von außen</button>',
  )
}
function settings() {
  showPanel(
    'settings',
    heading('R.M.S. Titanic', 'Einstellungen') +
      '<label>Ton<input type="checkbox" id="volume" ' +
      (audio.enabled ? 'checked' : '') +
      '></label>' +
      '<label>Bildqualität<select id="quality"><option value="1">Hoch</option><option value="0">Sparsam</option></select></label>' +
      '<label>Tageszeit<select id="light"><option>Tag</option><option>Nacht</option></select></label>' +
      '<label>Sicht auf See<select id="mist"><option>Klar</option><option>Dunst</option><option>Nebel</option></select></label>' +
      '<label>Blickempfindlichkeit<input type="range" min=".3" max="2" value="' +
      controls.sensitivity +
      '" step=".1" id="sense"></label>' +
      '<button class="inline" data-action="full">' +
      icon('expand') +
      'Vollbild</button>',
  )
  $<HTMLSelectElement>('quality').value = String(+controls.high)
  $<HTMLSelectElement>('light').selectedIndex = +controls.night
  $<HTMLSelectElement>('mist').selectedIndex = controls.haze
  $('volume').onchange = () => {
    audio.mute(!$<HTMLInputElement>('volume').checked)
    apply()
  }
  $('quality').onchange = () => {
    controls.high = $<HTMLSelectElement>('quality').value === '1'
    apply()
  }
  $('light').onchange = () => {
    controls.night = !!$<HTMLSelectElement>('light').selectedIndex
    apply()
  }
  $('mist').onchange = () => {
    controls.haze = $<HTMLSelectElement>('mist').selectedIndex
    apply()
  }
  $('sense').oninput = () => {
    controls.sensitivity = Number($<HTMLInputElement>('sense').value)
    apply()
  }
}
function screenError(err: unknown) {
  console.error(err)
  showPanel(
    'error',
    heading('R.M.S. Titanic', 'Ansicht nicht verfügbar') +
      '<p id="err"></p><button class="inline" data-action="reload">Erneut laden</button>',
  )
  $('err').textContent = String(err).includes('WebGL')
    ? 'Für das 3D-Modell wird WebGL 2 benötigt. Bitte prüfe die Hardwarebeschleunigung im Browser.'
    : String(err)
}
async function go(id: string) {
  if (loading) return
  dialog.close()
  loading = true
  audio.wake()
  const first = !world
  if (first) $('busy').hidden = false
  try {
    if (!world) {
      await new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok())))
      world = await init(canvas, () => back(true))
      if (qa) Object.assign(window, { qa: { world, go, places } })
      apply()
    }
    world.start(id)
    active = id
    visibility()
    if (id === 'film') {
      scrub.value = '0'
      $('fade').style.opacity = '1'
      canvas.style.cursor = 'none'
      actionButtons('pause', 'pause', 'Pause')
    } else {
      const orbit = id === 'orbit',
        p = place(id)
      if (!orbit) {
        previous = id
        menuDeck = p.deck
      }
      $('location').textContent = orbit ? 'Außenansicht' : p.title
      $('deck').textContent = orbit || id === 'boat' ? 'R.M.S. Titanic' : decks[p.deck]
      $('read').innerHTML = icon(orbit ? 'compass' : 'book') + (orbit ? 'An Bord' : 'Rauminfo')
      if (first || orbit) {
        $('tip').textContent = orbit
          ? 'Ziehen zum Drehen · Mausrad zum Zoomen'
          : 'WASD zum Gehen · Ziehen zum Umsehen'
        $('tip').classList.add('show')
        clearTimeout(tip)
        tip = window.setTimeout(() => $('tip').classList.remove('show'), 5500)
      }
    }
  } catch (err) {
    screenError(err)
  } finally {
    $('busy').hidden = true
    loading = false
  }
}
function reveal() {
  if (active !== 'film') return
  $('cinema').classList.add('show')
  canvas.style.cursor = 'default'
  clearTimeout(filmButtons)
  if (!world?.state.paused)
    filmButtons = window.setTimeout(() => {
      $('cinema').classList.remove('show')
      canvas.style.cursor = 'none'
    }, 2100)
}
function act(action: string) {
  if (loading) return
  switch (action) {
    case 'back':
      back()
      break
    case 'tour':
      void go('boat')
      break
    case 'movie':
      void go('film')
      break
    case 'close':
      dialog.close()
      break
    case 'reload':
      location.reload()
      break
    case 'map':
      map()
      break
    case 'settings':
      settings()
      break
    case 'help':
      showPanel(
        'help',
        heading('Rundgang', 'Steuerung') +
          [
            ['Gehen · schneller gehen', 'W A S D · Shift'],
            ['Umsehen', 'Ziehen · ← →'],
            ['Deckplan öffnen', 'M'],
            ['Rauminfo lesen', 'E'],
            ['Person ansprechen · Tür benutzen', 'R'],
            ['Außenansicht · an Bord', 'F'],
            ['Tageszeit · Sichtweite', 'N · V'],
            ['Hilfe · Menü', 'H · Esc'],
            ['Film pausieren', 'Leertaste'],
          ]
            .map(([f, b]) => '<div class="line">' + f + '<kbd>' + b + '</kbd></div>')
            .join(''),
      )
      break
    case 'info':
      showPanel(
        'info',
        heading('10. bis 15. April 1912', 'Die Jungfernfahrt') +
          '<p>Am 10. April 1912 verlässt die Titanic Southampton. Über Cherbourg und Queenstown nimmt sie Kurs auf New York.</p><p>Am 14. April um 23.40 Uhr trifft sie im Nordatlantik auf einen Eisberg. Um 2.20 Uhr am folgenden Morgen versinkt das Schiff. Rund 1.500 Menschen verlieren ihr Leben.</p><p>Der Rundgang führt zu ' +
          places.length +
          ' Stationen an Bord. Der kurze Film erzählt die letzten Stunden in Zeitraffer.</p><p><a href="https://www.rmg.co.uk/stories/maritime-history/rms-titanic-facts" target="_blank" rel="noopener noreferrer">Royal Museums Greenwich ↗</a></p>',
      )
      break
    case 'prev':
    case 'next':
      void go(adjacent(previous, action === 'prev' ? -1 : 1).id)
      break
    case 'meet': {
      const s = world!.state
      if (s.nearby) {
        const talk = encounter(active, s.nearby, controls.night)
        showPanel(
          'talk',
          heading(place(active).title, talk.name) +
            '<p>„' +
            talk.opening +
            '“</p><button class="inline" data-place="' +
            talk.target +
            '">' +
            talk.answer +
            icon('right') +
            '</button>',
        )
      } else {
        const target = exitAt(active, s.view.x, s.view.z, s.view.yaw)
        if (target) void go(target)
      }
      break
    }
    case 'read': {
      if (active === 'orbit') {
        void go(previous)
        break
      }
      const p = place(active)
      showPanel(
        'read',
        heading(decks[p.deck], p.title) +
          '<p>' +
          p.description +
          '</p><button data-action="next" class="inline">Weiter zu „' +
          adjacent(active, 1).title +
          '“' +
          icon('right') +
          '</button>',
      )
      break
    }
    case 'orbit':
      void go(active === 'orbit' ? previous : 'orbit')
      break
    case 'sound':
      audio.mute(audio.enabled)
      apply()
      break
    case 'full':
      void (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      ).catch(() => notice('Vollbild wird hier nicht unterstützt.'))
      break
    case 'day':
      controls.night = !controls.night
      apply()
      break
    case 'weather':
      controls.haze = (controls.haze + 1) % 3
      apply()
      notice('Sicht auf See · ' + ['Klar', 'Dunst', 'Nebel'][controls.haze])
      break
    case 'pause':
      if (world && active === 'film') {
        const s = world.state
        s.paused = !s.paused
        actionButtons('pause', s.paused ? 'play' : 'pause', s.paused ? 'Weiter' : 'Pause')
        reveal()
      }
      break
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button')
  if (!b) return
  if (b.dataset.deck) {
    menuDeck = Number(b.dataset.deck)
    map()
  }
  if (b.dataset.place) void go(b.dataset.place)
  if (b.dataset.action) act(b.dataset.action)
  b.blur()
})
const shortcuts: Record<string, string> = {
  KeyR: 'meet',
  KeyM: 'map',
  KeyE: 'read',
  KeyF: 'orbit',
  KeyN: 'day',
  KeyV: 'weather',
  KeyH: 'help',
  Escape: 'back',
}
window.addEventListener('keydown', (e) => {
  if (dialog.open || !active || e.ctrlKey || e.metaKey || e.altKey) return
  if (active === 'film') {
    if (e.code === 'Escape') act('back')
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) act('pause')
    }
    return
  }
  if (shortcuts[e.code]) {
    e.preventDefault()
    if (!e.repeat) act(shortcuts[e.code])
  } else world?.state.keys.add(e.code)
})
window.addEventListener('keyup', (e) => world?.state.keys.delete(e.code))
window.addEventListener('blur', () => world?.state.keys.clear())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.update('', 0, false, true)
})
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    world?.state.keys.add(b.dataset.key!)
  }
  b.onlostpointercapture = () => world?.state.keys.delete(b.dataset.key!)
})
let drag = -1,
  px = 0,
  py = 0
canvas.onpointerdown = (e) => {
  drag = e.pointerId
  px = e.clientX
  py = e.clientY
  canvas.setPointerCapture(drag)
  reveal()
}
canvas.onlostpointercapture = () => (drag = -1)
canvas.onpointermove = (e) => {
  reveal()
  if (!world || e.pointerId !== drag || !onTour()) return
  const p = world.state.view,
    scale = controls.sensitivity * (matchMedia('(pointer:coarse)').matches ? 0.006 : 0.004)
  p.yaw -= (e.clientX - px) * scale
  p.pitch -= (e.clientY - py) * scale * (active === 'orbit' ? -1 : 1)
  px = e.clientX
  py = e.clientY
}
canvas.onwheel = (e) => {
  if (world && active === 'orbit') world.state.orbitDistance += e.deltaY * 0.115
}
scrub.max = String(duration)
scrub.oninput = () => {
  if (world) {
    const s = world.state
    s.filmTime = Number(scrub.value)
    const before = s.paused
    s.paused = false
    world.render(performance.now())
    s.paused = before
    reveal()
  }
}
$('cinema').onpointermove = reveal
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  back()
  screenError('Die Grafikverbindung wurde unterbrochen.')
})
function loop(now: number) {
  try {
    if (world) {
      world.render(now)
      if (onTour()) {
        const s = world.state,
          p = s.view,
          link = exitAt(active, p.x, p.z, p.yaw)
        const label = s.nearby
          ? encounter(active, s.nearby, controls.night).name + ' ansprechen'
          : link
            ? place(link).title + ' betreten'
            : ''
        if ($('meet').dataset.label !== label) {
          $('meet').hidden = !label
          $('meet').dataset.label = label
          $('meet').innerHTML = '<kbd>R</kbd>' + label
        } else $('meet').hidden = !label
      }
      if (active === 'film') {
        $('fade').style.opacity = String(world.state.fade)
        scrub.value = String(world.state.filmTime)
      }
    }
  } catch (err) {
    back()
    screenError(err)
  }
  requestAnimationFrame(loop)
}
visibility()
requestAnimationFrame(loop)
