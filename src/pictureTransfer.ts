// One digit per picture, followed by a check digit for transcription errors.
export function travelCode(values: number[]) {
  const check = values.reduce((sum, value, i) => sum + value * [1, 3, 7, 9, 1][i], 0) % 10
  return values.join('') + check
}
export function readTravelCode(input: string) {
  const code = input.replace(/[\s-]/g, '')
  if (!/^[0-3]{5}[0-9]$/.test(code)) return null
  const values = code.slice(0, 5).split('').map(Number)
  return travelCode(values) === code ? values : null
}

export function setupTransfer(current: () => number[], merge: (values: number[]) => void) {
  const panel = document.querySelector<HTMLDialogElement>('#transfer')!
  const field = document.querySelector<HTMLInputElement>('#codeEntry')!
  const apply = document.querySelector<HTMLButtonElement>('#transferApply')!
  const info = document.getElementById('codeInfo')!
  function count(values: number[]) {
    const clues = values.filter((v) => v & 1).length
    const stamps = values.filter((v) => v & 2).length
    return clues + (clues === 1 ? ' Spur' : ' Spuren') + ' · ' + stamps + ' Stempel'
  }
  function draw() {
    const values = current()
    document.getElementById('travelCode')!.textContent = travelCode(values)
    document.getElementById('travelCount')!.textContent = count(values)
    field.value = ''
    apply.disabled = true
    info.textContent = 'Deine bisherigen Funde und Stempel bleiben erhalten.'
  }
  document.getElementById('transferOpen')!.onclick = () => {
    draw()
    panel.showModal()
  }
  document.getElementById('transferClose')!.onclick = () => panel.close()
  field.oninput = () => {
    apply.disabled = true
    const values = readTravelCode(field.value)
    if (!values) {
      info.textContent =
        field.value.replace(/[\s-]/g, '').length < 6
          ? 'Gib alle sechs Ziffern ein.'
          : 'Ungültiger Code. Prüfe die Ziffern.'
      return
    }
    const existing = current()
    const added = values.map((v, i) => v & ~existing[i])
    apply.disabled = !added.some(Boolean)
    info.textContent = apply.disabled ? 'Alles schon im Bordpass.' : 'Neu dazu kommen „' + count(added) + '“.'
  }
  apply.onclick = () => {
    const values = readTravelCode(field.value)
    if (!values || apply.disabled) return
    merge(values)
    draw()
    info.textContent = 'Bordpass ergänzt. Oben steht dein aktualisierter Code.'
  }
}
