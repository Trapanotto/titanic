/** Telegram desk of the Carpathia: tap a word in Morse code, keep the form. */
import { el } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { keepButton } from './album.ts'
import { seg } from './papers.ts'
import { Wire, alphabet } from './wire.ts'

const WORDS = ['LEBE', 'DANKE', 'GERETTET']
function printTelegram(card: HTMLCanvasElement, word: string) {
  card.width = 1080
  card.height = 620
  card.setAttribute('aria-label', 'Funktelegramm vom 15. April 1912 an meine Familie · ' + word)
  const ctx = card.getContext('2d')!
  const paper = ctx.createLinearGradient(0, 0, 1080, 620)
  paper.addColorStop(0, '#e3c896')
  paper.addColorStop(0.46, '#fff3d4')
  paper.addColorStop(1, '#ddbf8b')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, 620)
  ctx.strokeStyle = ctx.fillStyle = '#3c4641'
  ctx.lineWidth = 4
  ctx.strokeRect(22, 22, 1036, 576)
  ctx.lineWidth = 1.5
  ctx.strokeRect(31, 31, 1018, 558)
  for (const y of [166, 258, 503]) {
    ctx.beginPath()
    ctx.moveTo(31, y)
    ctx.lineTo(1049, y)
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.font = 'bold 52px Georgia, serif'
  ctx.fillText('F U N K T E L E G R A M M', 540, 103)
  ctx.font = '25px Georgia, serif'
  ctx.fillText('N O R D A T L A N T I K    ·    1 5 .   A P R I L   1 9 1 2', 540, 144)
  ctx.textAlign = 'left'
  ctx.font = 'italic 42px Georgia, serif'
  ctx.fillText('An meine Familie', 68, 226)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#172e43'
  ctx.font = 'bold 84px monospace'
  ctx.fillText([...word].join(' '), 540, 368)
  ctx.font = 'bold 42px monospace'
  ctx.fillText(
    [...word].map((c) => alphabet[c].replaceAll('.', '•').replaceAll('-', '−')).join('  '),
    540,
    453,
    935,
  )
  ctx.font = '26px Georgia, serif'
  ctx.fillText('R. M. S.  TITANIC    ·    Fiktive Erinnerung', 540, 557)
  ctx.translate(939, 203)
  ctx.scale(0.86, 0.86)
  ctx.rotate(-0.19)
  ctx.strokeStyle = ctx.fillStyle = '#963b2bd9'
  ctx.lineWidth = 4
  for (const radius of [89, 80]) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillRect(-88, -23, 176, 46)
  ctx.fillStyle = '#fff1d0'
  ctx.font = 'bold 22px monospace'
  ctx.fillText('AUFGENOMMEN', 0, 8)
  ctx.fillStyle = '#963b2b'
  ctx.fillText('15 IV', 0, -37)
  ctx.fillText('1912', 0, 52)
}


export function showTelegram(n: Night, back?: () => void) {
  return n.open('Telegramm an die Familie', root => {
    const desk = el('div.body')
    const start = (word: string) => {
      const w = new Wire(word), strip = el('div.paper', { 'aria-live': 'polite' }), hint = el('p.dim', { role: 'status' })
      strip.style.cssText = 'text-align:center;font:600 20px/1.5 ui-monospace,monospace;white-space:pre-wrap'
      const draw = (wrong = false) => {
        strip.textContent = [...word].map((c, i) => `${c} ${[...alphabet[c]].map((m, j) => (i < w.letter || (i === w.letter && j < w.index) ? (m === '.' ? '●' : '▬') : m === '.' ? '○' : '▭')).join(' ')}`).join('\n')
        if (w.done) {
          const card = el('canvas'); card.style.cssText = 'width:100%;border-radius:8px'; printTelegram(card, word)
          desk.replaceChildren(card, el('p', {}, 'Die Funker der Carpathia haben es aufgenommen.'), keepButton(n, card, 'Funktelegramm · ' + word))
        } else hint.textContent = (wrong ? 'Noch einmal. ' : '') + `${word[w.letter]}: ${w.want === '.' ? 'kurz' : 'lang'}`
      }
      const tap = (m: string) => { n.ctx.sound.play('morse', { volume: 0.7, text: m }); draw(!w.tap(m)) }
      const keys = el('div.seg', {}, el('button', { onclick: () => tap('.') }, 'Kurz'), el('button', { onclick: () => tap('-') }, 'Lang'))
      desk.replaceChildren(strip, keys, hint); draw()
    }
    root.append(el('p.dim', {}, 'Welches Wort soll ankommen?'), seg(WORDS.map(w => [w, w] as const), WORDS[0], start), desk)
    start(WORDS[0])
  }, back)
}
