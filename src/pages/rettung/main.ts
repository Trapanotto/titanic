/** Fifteen minutes to the last boat, turn by turn on the plan of the ship. Afterwards the search at sea. */
import { $, button, icon, sheet } from '../ui.ts'
import { store } from '../store.ts'
import { offline } from '../offline.ts'
import { clock, launches } from './night.ts'
import { trace } from './route.ts'
import { plan } from './map.ts'
import { boardTurns } from './turns.ts'

const disk = store('titanic.rettung.')
const act = $<HTMLButtonElement>('act'), rush = $<HTMLButtonElement>('rush'), skip = $<HTMLButtonElement>('skip'), undo = $<HTMLButtonElement>('undo'), story = $('story')
$('home').innerHTML = icon.back; $('menuOpen').innerHTML = icon.menu; undo.innerHTML = icon.undo
let board = boardTurns(disk.read('zuege', 'titanic.rescueBoard.v1'))

const precise = (at: number) => { const s = Math.floor(at * 60 + 1e-7); return clock(s / 60) + ':' + String(s % 60).padStart(2, '0') }
const arrival = (fast: boolean) => { const r = board.preview(fast); return r.reason ? 'zu spät' : precise(r.end.minutes) }
const over = () => board.game.aboard >= 0 || !!board.reason
function show() {
  const { game, moves, boosts, reason } = board, done = over()
  disk.write('zuege', moves)
  $('clock').textContent = precise(game.minutes)
  $('clock').setAttribute('datetime', precise(game.minutes))
  $('map').innerHTML = plan(game)
  const s = launches[1] * 60 - Math.floor(game.minutes * 60 + 1e-7)
  $('left').textContent = `Noch ${Math.floor(s / 60)} min ${s % 60} s bis zum letzten Boot`
  $('left').hidden = done
  const letter = game.jacket && game.letter === 'desk', nora = game.bell && game.escort === 'waiting'
  undo.disabled = !moves.length
  skip.hidden = done || !(letter || nora)
  skip.textContent = letter ? 'Brief zurücklassen' : 'Ohne Nora weiter'
  rush.hidden = done || !boosts
  if (!rush.hidden) rush.textContent = `Beeilen (${boosts}) · ${arrival(true)}`
  act.textContent = game.aboard >= 0 ? 'Weiter auf See' : reason ? 'Noch einmal' : `${trace(game)?.goal.action || 'Zum Ziel'} · ${arrival(false)}`
  again.hidden = game.aboard < 0
  story.textContent = reason ? reason + '.'
    : game.aboard >= 0 ? ['Du bist im Boot.', game.escort === 'reunited' && 'Nora ist bei ihrem Bruder.', game.letter === 'delivered' && 'Claras Brief ist beim Steward.'].filter(Boolean).join(' ')
      : letter ? 'Claras Brief liegt auf dem Tisch. Der Umweg führt später zum Steward an Backbord.'
        : nora ? 'Nora wartet vor A 20. Bringst du sie zu ihrem Bruder?'
          : !game.jacket ? 'Der rechte Aufgang ist gesperrt. Die Weste liegt am Bett. Die Uhr läuft nur, wenn du ziehst.'
            : game.logbook.at(-1)!.text + '.'
}
function turn(moves: string[]) {
  // Another way aboard starts another search.
  if (board.game.aboard >= 0) void sea().then(m => m.forget()).catch(() => {})
  board = boardTurns(moves)
  show()
}
const fail = (e: unknown) => { console.warn(e); story.textContent = 'Laden fehlgeschlagen. Bitte die Verbindung prüfen und noch einmal tippen.' }
const sea = () => import('./sea.ts')
const again = button('Neu beginnen', () => turn([]))
rush.after(again)
act.onclick = () => { if (board.game.aboard >= 0) void sea().then(m => m.campaign()).catch(fail); else turn(board.reason ? [] : [...board.moves, 'act']) }
rush.onclick = () => turn([...board.moves, 'rush'])
skip.onclick = () => turn([...board.moves, 'skip'])
undo.onclick = () => turn(board.moves.slice(0, -1))

const menu = sheet('Menü', '<div class="rows"></div>'), rows = menu.dialog.querySelector('.rows')!
const log = sheet('Deine Etappen', '<div id="journal"></div>')
const link = (text: string, href: string) => { const a = document.createElement('a'); a.className = 'b'; a.href = href; a.textContent = text; rows.append(a); return a }
rows.append(
  button('Seeübungen', () => { menu.close(); void sea().then(m => m.drills()).catch(fail) }),
  button('Deine Etappen', () => {
    menu.close()
    log.get('journal').replaceChildren(...board.game.logbook.map(r => { const p = document.createElement('p'); p.textContent = clock(r.at) + ' · ' + r.text; return p }))
    log.open()
  }),
)
if (offline) {
  const back = (e: Event) => { e.preventDefault(); parent.postMessage('rettung-zu', '*') }
  $('home').onclick = back
  $('home').setAttribute('aria-label', 'Zum Bilderrundgang')
  rows.append(button('Bilderrundgang', () => { menu.close(); parent.postMessage('rettung-zu', '*') }))
} else {
  link('Bilderrundgang', './bilder.html')
  link('Die letzte Nacht in 3D', './?play=night')
  link('Hauptmenü', './')
  if (import.meta.env.PROD) link('Offline-Datei laden', './Titanic-Offline.html').download = ''
}
const small = document.createElement('p')
small.className = 'dim small'; small.style.marginTop = '14px'
small.textContent = 'Die Tasten zeigen die Bordzeit nach deinem Zug. Viermal kannst du dich beeilen. Die Rettung ist erfunden, der Plan vereinfacht.'
rows.after(small)
$('menuOpen').onclick = () => menu.open()
show()
