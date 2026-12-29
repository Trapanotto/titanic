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

export function telegramDesk() {
  const desk = document.querySelector<HTMLDetailsElement>('#telegramDesk')!
  const choice = desk.querySelector('select')!
  const strip = desk.querySelector('#wireStrip')!
  const hint = desk.querySelector('#wireHint')!
  const short = desk.querySelector<HTMLButtonElement>('#wireShort')!
  const long = desk.querySelector<HTMLButtonElement>('#wireLong')!
  const reset = desk.querySelector<HTMLButtonElement>('#wireReset')!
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
    if (done) {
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
