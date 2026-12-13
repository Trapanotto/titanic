import * as T from 'three'
import type { Walker } from './passages.ts'
import { wireCopy } from './telegram.ts'

export const writingDesk = { x: 3.902, z: -4.211 }
const heading = 'R.M.S. TITANIC'
const max = 368
export function letterAt(p: Walker) {
  const x = p.x - writingDesk.x,
    z = p.z - writingDesk.z,
    r = Math.hypot(x, z)
  if (z < 0.13 || r > 2.261 || Math.sin(p.yaw) * x + Math.cos(p.yaw) * z < r * 0.705) return
  return { kind: 'letter', label: 'Brief oder Telegramm schreiben' } as const
}
export const letterHTML = [
  '<small>Schreibzimmer · A-Deck</small>',
  '<h2 id="modalTitle">Ein Gruß von Bord</h2>',
  '<div style="padding:1rem 1.3rem;background:#f9f0d7;color:#16345a;border-radius:3px;box-shadow:inset 0 0 0 5px #e5d4ad;text-align:center;font:600 14px Georgia,serif;letter-spacing:.13em">',
  '<span style="color:#a33535">★</span> WHITE STAR LINE',
  '<div style="margin:.4em 0 .7em;font:italic 14px Georgia,serif;letter-spacing:.06em">' + heading + '</div>',
  '<textarea id="writing-letter" aria-label="Brieftext" maxlength="' +
    max +
    '" rows="8" placeholder="Meine Lieben, …" style="width:100%;display:block;border:0;outline-offset:3px;resize:vertical;color:#1b3655;background:repeating-linear-gradient(transparent 0 27px,#afac944f 27px 28px);font:italic 18px/28px Georgia,serif;padding:0"></textarea>',
  '</div><p class="wire-note">Du kannst den Brief hier lassen oder ihn als Telegramm zum Zahlmeister bringen. Der Text bleibt bis zum Neuladen in diesem Browser.</p>',
  '<output id="wire-copy" aria-live="polite"></output>',
  '<div class="wire-actions"><button class="inline" type="button" id="paper-take">Telegramm mitnehmen</button><button type="button" id="paper-done">Brief liegen lassen</button><button type="button" id="paper-reset">Leeren</button></div>',
].join('')

// A single reusable paper texture. Keep the visitor’s words in memory, never in markup or storage.
let note = '',
  material: T.MeshStandardMaterial | undefined
function refresh() {
  const map = material?.map
  if (!map) return
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  c.fillStyle = '#fff6dc'
  c.fillRect(0, 0, 640, 928)
  c.fillStyle = '#a11b2c'
  c.beginPath()
  c.moveTo(261, 26)
  c.lineTo(379, 26)
  c.lineTo(351, 53)
  c.lineTo(379, 80)
  c.lineTo(261, 80)
  c.fill()
  c.fillStyle = '#f7ebcc'
  c.font = '42px Georgia'
  c.textAlign = 'center'
  c.fillText('★', 303, 68)
  c.fillStyle = '#1d3853'
  c.font = 'bold 18px Georgia'
  c.fillText('W H I T E   S T A R   L I N E', 320, 109)
  c.font = 'italic 25px Georgia'
  c.fillText(heading, 320, 145)
  c.font = 'italic 28px Georgia'
  const lines: string[] = []
  for (const paragraph of note.split('\n')) {
    let line = ''
    for (const ch of paragraph) {
      if (line.length >= 34 || c.measureText(line + ch).width > 538) {
        lines.push(line)
        line = ''
      }
      line += ch
    }
    lines.push(line)
  }
  c.textAlign = 'left'
  for (const [i, line] of lines.entries()) if (i < 17) c.fillText(line, 48, 209 + 41 * i, 545)
  map.needsUpdate = true
}
export function stationery() {
  if (material) return material
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 928
  const map = new T.CanvasTexture(c)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  material = new T.MeshStandardMaterial({ map, roughness: 0.914 })
  refresh()
  return material
}
export function bindLetter(dialog: HTMLDialogElement, take?: (note: string) => void) {
  const input = dialog.querySelector<HTMLTextAreaElement>('#writing-letter')!
  const fold = dialog.querySelector<HTMLButtonElement>('#paper-take')!
  const preview = dialog.querySelector<HTMLOutputElement>('#wire-copy')!
  function update() {
    const copy = wireCopy(input.value)
    fold.disabled = !!take && !!copy.warning
    preview.textContent = !take
      ? 'Dein Telegramm ist bereits unterwegs.'
      : copy.warning || 'Funktext · ' + copy.text + ' · ' + copy.text.length + '/48'
  }
  if (take) fold.onclick = () => take(input.value)
  else {
    fold.textContent = 'Mein Telegramm'
    fold.dataset.action = 'wire'
  }
  input.value = note
  update()
  input.oninput = () => {
    note = input.value
    refresh()
    update()
  }
  dialog.querySelector<HTMLButtonElement>('#paper-reset')!.onclick = () => {
    input.value = note = ''
    refresh()
    update()
    input.focus()
  }
  dialog.querySelector<HTMLButtonElement>('#paper-done')!.onclick = () => dialog.close()
  input.focus()
  input.setSelectionRange(note.length, note.length)
}
