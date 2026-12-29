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
  const code = document.getElementById('travelCode')!
  const link = document.querySelector<HTMLButtonElement>('#copyLink')!
  const web = location.protocol === 'https:' || location.protocol === 'http:'
  link.hidden = !web || !navigator.clipboard?.writeText
  async function copy(asLink: boolean) {
    const value = travelCode(current())
    const text = asLink ? location.origin + location.pathname + '#reise=' + value : value
    try {
      await navigator.clipboard.writeText(text)
      if (panel.open && !field.value && code.textContent === value)
        info.textContent = asLink
          ? 'Link mit Reisecode kopiert. Öffne ihn auf dem anderen Gerät.'
          : 'Reisecode kopiert.'
    } catch {
      if (!panel.open || field.value || code.textContent !== value) return
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      info.textContent = 'Kopieren blockiert. Übertrage die sechs Ziffern von Hand.'
    }
  }
  link.onclick = () => void copy(true)
  document.getElementById('copyCode')!.onclick = () => void copy(false)
  function count(values: number[]) {
    const clues = values.filter((v) => v & 1).length
    const stamps = values.filter((v) => v & 2).length
    return clues + (clues === 1 ? ' Spur' : ' Spuren') + ' · ' + stamps + ' Stempel'
  }
  function draw() {
    const values = current()
    code.textContent = travelCode(values)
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
  function preview() {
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
    info.textContent = apply.disabled
      ? 'Alles schon im Bordpass.'
      : 'Zusätzlich im Bordpass · ' + count(added)
  }
  field.oninput = preview
  field.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      field.blur()
      apply.focus()
    }
  }
  // Opening a shared link only previews the merge. Keep this tab's progress
  // untouched until the player confirms, and never copy query parameters.
  function previewLink() {
    if (!/^#reise=[0-9]{6}$/.test(location.hash)) return
    const incoming = location.hash.slice(7)
    draw()
    field.value = incoming
    preview()
    if (!panel.open) panel.showModal()
    try {
      history.replaceState(history.state, '', location.pathname + location.search)
    } catch {
      // Preview still works if history changes are unavailable.
    }
  }
  if (web) {
    previewLink()
    window.addEventListener('hashchange', previewLink)
  }
  apply.onclick = () => {
    const values = readTravelCode(field.value)
    if (!values || apply.disabled) return
    merge(values)
    draw()
    info.textContent = 'Bordpass ergänzt. Oben steht dein aktualisierter Code.'
  }
}
