const alphabet: Record<string, string> = {
  A: '.-',
  B: '-...',
  D: '-..',
  E: '.',
  G: '--.',
  K: '-.-',
  L: '.-..',
  N: '-.',
  R: '.-.',
  T: '-',
}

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

export function telegramDesk(store: (card: HTMLCanvasElement, title: string) => Promise<void>) {
  const desk = document.querySelector<HTMLDetailsElement>('#telegramDesk')!
  const choice = desk.querySelector('select')!
  const strip = desk.querySelector('#wireStrip')!
  const hint = desk.querySelector('#wireHint')!
  const short = desk.querySelector<HTMLButtonElement>('#wireShort')!
  const long = desk.querySelector<HTMLButtonElement>('#wireLong')!
  const reset = desk.querySelector<HTMLButtonElement>('#wireReset')!
  const receipt = desk.querySelector('#wireReceipt') as HTMLElement
  const card = desk.querySelector<HTMLCanvasElement>('#wireCard')!
  const keep = desk.querySelector<HTMLButtonElement>('#wireKeep')!
  const status = desk.querySelector('#wireStatus')!
  let version = 0
  keep.onclick = async () => {
    if (receipt.hidden || keep.disabled) return
    const current = version
    keep.disabled = true
    status.textContent = 'Wird gespeichert …'
    try {
      await store(card, 'Funktelegramm · ' + choice.value)
      if (current === version) status.textContent = 'Im Fotoalbum gespeichert'
    } catch {
      if (current === version) {
        status.textContent = 'Fotoalbum nicht verfügbar'
        keep.disabled = false
      }
    }
  }
  let letter = 0,
    index = 0
  function render(error = false) {
    const word = choice.value
    strip.replaceChildren(
      ...Array.from(word, (symbol, i) => {
        const cell = document.createElement('span')
        cell.textContent = symbol
        if (i === letter) cell.setAttribute('aria-current', 'step')
        if (i < letter) cell.className = 'received'
        const code = document.createElement('b')
        for (const [j, mark] of [...alphabet[symbol]].entries()) {
          const part = document.createElement('i')
          part.textContent = mark === '.' ? '•' : '−'
          if (i < letter || (i === letter && j < index)) part.className = 'received'
          code.append(part)
        }
        cell.append(code)
        return cell
      }),
    )
    const done = letter === word.length
    short.disabled = long.disabled = done
    receipt.hidden = !done
    if (done) {
      printTelegram(card, word)
      hint.textContent = 'Funkstation · „' + word + '“ vollständig aufgenommen.'
      reset.focus({ preventScroll: true })
      return
    }
    const symbol = word[letter]
    const mark = alphabet[symbol][index] === '.' ? 'kurz' : 'lang'
    hint.textContent = (error ? 'Noch einmal · ' : '') + symbol + ' · Zeichen ' + (index + 1) + ' · ' + mark
  }
  function enter(mark: string) {
    const symbol = choice.value[letter]
    if (!symbol) return
    const code = alphabet[symbol]
    if (code[index] !== mark) return render(true)
    if (++index === code.length) {
      letter++
      index = 0
    }
    render()
  }
  function restart() {
    version++
    keep.disabled = false
    status.textContent = ''
    index = letter = 0
    render()
  }
  choice.onchange = restart
  reset.onclick = restart
  short.onclick = () => enter('.')
  long.onclick = () => enter('-')
  desk.onkeydown = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target === choice || !desk.open) return
    if (e.code !== 'Digit1' && e.code !== 'Digit2') return
    e.preventDefault()
    if (!e.repeat) enter(e.code === 'Digit1' ? '.' : '-')
  }
  return (rescued: boolean) => {
    desk.hidden = !rescued
    desk.open = false
    choice.selectedIndex = 0
    if (rescued) restart()
  }
}
