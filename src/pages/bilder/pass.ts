/** Boarding pass: a stamp for every duty, a picture to keep, and a code that carries the progress to another device. */
import { count, save, sheet } from '../ui.ts'
import { stops, type Duty } from './stops.ts'
import { readTravelCode, travelCode } from './travelCode.ts'

interface Link { found: Set<number>; stamps: Set<Duty>; play(i: number): void; merged(): void }
let run: ReturnType<typeof setup> | undefined
export function open(link: Link) { (run ??= setup(link)).open() }
export function incoming(code: string) { run?.incoming(code) }
function setup({ found, stamps, play, merged }: Link) {
  const s = sheet('Bordpass', `<p class="dim" id="passStatus" role="status"></p><div class="pass" id="passList"></div>
<div class="acts" style="margin-top:14px"><button class="b" id="transferOpen">Reisecode</button><button class="b main" id="passSave">Bild sichern</button></div>`)
  const rows = stops.map((stop, i) => {
    const b = document.createElement('button')
    b.innerHTML = `<span class="seal"></span><span>${stop.game}<small>${stop.goal}</small></span>`
    b.onclick = () => { s.close(); play(i) }
    s.get('passList').append(b)
    return b
  })
  function draw() {
    const all = stamps.size === stops.length
    s.title(`Bordpass · ${stamps.size} / 5`)
    s.get('passStatus').textContent = all ? 'Alle fünf Dienste geschafft!' : 'Jeder Dienst bringt einen Stempel.'
    s.get('passSave').hidden = !all
    stops.forEach((stop, i) => {
      const done = stamps.has(stop.duty), seal = rows[i].querySelector('.seal')!
      seal.textContent = done ? '✓' : String(i + 1)
      rows[i].classList.toggle('earned', done)
      rows[i].setAttribute('aria-label', `${stop.game} · ${stop.goal} · ${done ? 'gestempelt' : 'offen'}`)
    })
  }
  s.get('passSave').onclick = () => import('./souvenir.ts').then(m => save('Titanic-Bordpass.png', m.souvenir(stops.map(p => p.game)).toDataURL())).catch(() => { s.get('passStatus').textContent = 'Das Bild konnte nicht erstellt werden. Deine Stempel bleiben erhalten.' })

  // ---- travel code -----------------------------------------------------------------
  const t = sheet('Reisecode', `<div><output class="code" id="travelCode"></output><p class="dim small" id="travelCount" style="text-align:center;margin:4px 0 12px"></p>
<div class="acts"><button class="b" id="copyCode">Code kopieren</button><button class="b" id="copyLink">Link kopieren</button></div></div>
<div><label class="small dim" for="codeEntry" style="display:block;margin-top:18px">Code von einem anderen Gerät</label><input class="field" id="codeEntry" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="000000" maxlength="12">
<p class="note" id="codeInfo" role="status"></p><div class="acts"><button class="b main" id="transferApply">Ergänzen</button></div></div>`, true)
  const field = t.get<HTMLInputElement>('codeEntry'), apply = t.get('transferApply'), info = t.get('codeInfo'), code = t.get<HTMLElement>('travelCode')
  const web = /^https?:$/.test(location.protocol), current = () => stops.map((p, i) => Number(found.has(i)) + 2 * Number(stamps.has(p.duty)))
  const tally = (v: number[]) => count(v.filter(n => n & 1).length, 'Spur', 'Spuren') + ' · ' + count(v.filter(n => n & 2).length, 'Stempel', 'Stempel')
  t.get('copyLink').hidden = !web || !navigator.clipboard
  function fill() {
    code.textContent = travelCode(current())
    t.get('travelCount').textContent = tally(current())
    field.value = ''; apply.disabled = true
    info.textContent = 'Was du schon hast, bleibt erhalten.'
  }
  async function copy(asLink: boolean) {
    try {
      await navigator.clipboard.writeText(asLink ? location.origin + location.pathname + '#reise=' + code.textContent : code.textContent!)
      info.textContent = asLink ? 'Link kopiert. Öffne ihn auf dem anderen Gerät.' : 'Code kopiert.'
    } catch {
      getSelection()?.selectAllChildren(code)
      info.textContent = 'Kopieren blockiert. Übertrage die sechs Ziffern von Hand.'
    }
  }
  t.get('copyCode').onclick = () => void copy(false)
  t.get('copyLink').onclick = () => void copy(true)
  function preview() {
    apply.disabled = true
    const v = readTravelCode(field.value)
    if (!v) { info.textContent = field.value.replace(/[\s-]/g, '').length < 6 ? 'Gib alle sechs Ziffern ein.' : 'Ungültiger Code. Prüfe die Ziffern.'; return }
    const have = current(), added = v.map((n, i) => n & ~have[i])
    apply.disabled = !added.some(Boolean)
    info.textContent = apply.disabled ? 'Das ist schon alles in deinem Bordpass.' : 'Kommt dazu: ' + tally(added)
  }
  field.oninput = preview
  field.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); field.blur(); apply.focus() } }
  apply.onclick = () => {
    const v = readTravelCode(field.value)
    if (!v) return
    v.forEach((n, i) => { if (n & 1) found.add(i); if (n & 2) stamps.add(stops[i].duty) })
    merged(); draw(); fill()
    info.textContent = 'Bordpass ergänzt. Oben steht dein neuer Code.'
  }
  s.get('transferOpen').onclick = () => { fill(); t.open() }
  return {
    open() { draw(); s.open() },
    incoming(c: string) {
      fill(); field.value = c; preview(); t.open()
      try { history.replaceState(history.state, '', location.pathname + location.search) } catch { /* the preview works anyway */ }
    },
  }
}
