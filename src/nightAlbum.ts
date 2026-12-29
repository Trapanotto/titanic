type Picture = { blob: Blob; title: string }
const el = (id: string) => document.getElementById(id)!

// Only open storage when the player asks for the album. Resolve writes
// after transaction completion so a quota failure cannot look like success.
async function albumRequest<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('titanic.night.album', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('photos', { autoIncrement: true })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => resolve(open.result)
  })
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('photos', mode)
      tx.onabort = () => reject(tx.error)
      const req = request(tx.objectStore('photos'))
      tx.oncomplete = () => resolve(req.result)
    })
  } finally {
    db.close()
  }
}
export function nightAlbum() {
  const album = el('photoAlbum') as HTMLDetailsElement
  const image = el('albumImage') as HTMLImageElement
  const download = el('albumDownload') as HTMLAnchorElement
  const status = el('albumStatus')
  const prev = el('albumPrev') as HTMLButtonElement
  const next = el('albumNext') as HTMLButtonElement
  const large = el('albumLarge') as HTMLDialogElement
  const full = el('albumFull') as HTMLImageElement
  const fullPrev = el('fullPrev') as HTMLButtonElement
  const fullNext = el('fullNext') as HTMLButtonElement
  const expand = el('albumExpand')
  function enlarge() {
    full.src = image.src
    full.alt = image.alt
    fullPrev.disabled = prev.disabled
    fullNext.disabled = next.disabled
  }
  expand.onclick = () => {
    if (!url) return
    enlarge()
    large.showModal()
    el('fullClose').focus()
  }
  large.onclose = () => full.removeAttribute('src')
  el('fullClose').onclick = () => large.close()
  fullPrev.onclick = () => prev.click()
  fullNext.onclick = () => next.click()
  large.onkeydown = (event) => {
    if (event.key === 'ArrowLeft') prev.click()
    if (event.key === 'ArrowRight') next.click()
  }
  for (const target of [full, image]) {
    let start: { id: number; x: number; y: number } | undefined
    target.draggable = false
    let swiped = false
    target.onclick = (e) => {
      if (swiped) e.stopPropagation()
    }
    target.onpointerdown = (e) => {
      if (!e.isPrimary) return
      swiped = false
      target.setPointerCapture(e.pointerId)
      start = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    target.onpointercancel = () => {
      start = undefined
    }
    target.onpointerup = (e) => {
      if (!start || start.id !== e.pointerId) return
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y
      start = undefined
      if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.5) return
      swiped = true
      if (dx < 0) next.click()
      else prev.click()
    }
  }
  let keys: IDBValidKey[] = []
  let index = 0,
    revision = 0,
    url = ''
  const picked = new Map<IDBValidKey, Picture>()
  const pick = el('pickPhoto') as HTMLButtonElement
  const preview = el('sheetPreview') as HTMLImageElement
  const sheet = el('sheetDownload') as HTMLAnchorElement
  const count = el('pickCount')
  let currentPhoto: Picture | undefined
  let generation = 0
  function updatePicker() {
    const chosen = picked.has(keys[index])
    pick.disabled = !currentPhoto || (!chosen && picked.size === 3)
    pick.setAttribute('aria-pressed', String(chosen))
    pick.textContent = chosen ? 'Aus Auswahl nehmen' : 'Foto wählen'
  }
  function clearSheet() {
    generation++
    if (sheet.href) URL.revokeObjectURL(sheet.href)
    preview.hidden = sheet.hidden = true
    preview.removeAttribute('src')
    sheet.removeAttribute('href')
    count.textContent = picked.size + ' / 3'
  }
  const compact = el('compactSheet') as HTMLInputElement
  let pending = Promise.resolve()
  compact.onchange = refreshSheet
  pick.onclick = () => {
    if (!currentPhoto) return
    const key = keys[index]
    if (picked.has(key)) picked.delete(key)
    else picked.set(key, currentPhoto)
    updatePicker()
    refreshSheet()
  }
  function refreshSheet() {
    clearSheet()
    if (!picked.size) return
    const token = generation
    // Rapid selection changes must not decode several large photos at once.
    pending = pending.then(() => renderSheet(token))
  }
  async function renderSheet(token: number) {
    if (token !== generation) return
    try {
      const { souvenir } = await import('./nightTriptych.ts')
      if (token !== generation) return
      const blob = await souvenir([...picked.values()], compact.checked, () => token !== generation)
      if (!blob || token !== generation) return
      preview.src = sheet.href = URL.createObjectURL(blob)
      preview.hidden = sheet.hidden = false
    } catch {
      if (token === generation) count.textContent = 'Vorschau nicht verfügbar.'
    }
  }
  const zip = el('albumZip') as HTMLButtonElement
  const archiveStatus = el('archiveStatus')
  let job: AbortController | undefined
  zip.onclick = async () => {
    if (job) return job.abort()
    if (!keys.length) return
    const selection = [...keys]
    const controller = (job = new AbortController())
    const progress = (n: number) => {
      archiveStatus.textContent = 'ZIP wird erstellt · ' + n + ' / ' + selection.length
    }
    progress(0)
    zip.textContent = 'ZIP abbrechen'
    try {
      const { albumArchive } = await import('./nightArchive.ts')
      const blob = await albumArchive(
        selection,
        (key) => albumRequest('readonly', (store) => store.get(key)),
        progress,
        controller.signal,
      )
      controller.signal.throwIfAborted()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'Titanic-Fotoalbum.zip'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      archiveStatus.textContent = 'ZIP entpacken und Fotoalbum.html öffnen · ' + selection.length + ' PNG'
    } catch (error) {
      if (job !== controller) return
      archiveStatus.textContent = controller.signal.aborted
        ? 'ZIP abgebrochen.'
        : error instanceof RangeError
          ? 'Album zu groß. Speichere Bilder einzeln.'
          : 'ZIP fehlgeschlagen. Öffne das Album erneut.'
    } finally {
      if (job === controller) {
        job = undefined
        zip.textContent = 'Alle Bilder als ZIP speichern'
      }
    }
  }
  function clear() {
    picked.clear()
    currentPhoto = undefined
    clearSheet()
    job?.abort()
    job = undefined
    zip.textContent = 'Alle Bilder als ZIP speichern'
    archiveStatus.textContent = ''
    revision++
    if (!album.open && large.open) large.close()
    if (url) URL.revokeObjectURL(url)
    url = ''
    image.removeAttribute('src')
    download.removeAttribute('href')
    el('albumView').hidden = true
  }
  async function show(position: number, reload = false) {
    // Keep the previous frame in place until the next blob arrives. This
    // preserves the scroll position and keyboard focus in the inline album.
    const current = ++revision
    pick.disabled = true
    status.textContent = 'Album wird geöffnet …'
    try {
      if (reload) {
        const ids = await albumRequest('readonly', (s) => s.getAllKeys())
        if (current !== revision) return
        keys = ids.reverse()
      }
      if (!keys.length) {
        status.textContent = 'Noch keine Bilder. Öffne den Fotomodus mit P und wähle „Ins Album“.'
        return
      }
      const target = Math.max(0, Math.min(keys.length - 1, position))
      const picture: Picture = await albumRequest('readonly', (s) => s.get(keys[target]))
      if (current !== revision) return
      const previous = url
      url = URL.createObjectURL(picture.blob)
      if (previous) URL.revokeObjectURL(previous)
      index = target
      currentPhoto = picture
      updatePicker()
      image.src = download.href = url
      image.alt = picture.title
      download.download = 'Titanic-Album-' + keys[index] + '.png'
      prev.disabled = index === 0
      next.disabled = index === keys.length - 1
      if (large.open) enlarge()
      status.textContent = index + 1 + ' / ' + keys.length + ' · ' + picture.title
      el('albumView').hidden = false
    } catch {
      if (current === revision && large.open) large.close()
      if (current === revision)
        status.textContent = 'Auf das lokale Album kann gerade nicht zugegriffen werden.'
    }
  }
  album.ontoggle = () => (album.open ? void show(0, true) : clear())
  prev.onclick = () => void show(index - 1)
  next.onclick = () => void show(index + 1)
  el('albumDelete').onclick = async () => {
    const key = keys[index]
    if (!url || !confirm('Dieses Bild aus dem lokalen Album löschen?')) return
    clear()
    const current = revision
    try {
      await albumRequest('readwrite', (s) => s.delete(key))
      if (current === revision) await show(index, true)
    } catch {
      if (current === revision && large.open) large.close()
      if (current === revision)
        status.textContent = 'Bild konnte nicht gelöscht werden. Öffne das Album erneut.'
    }
  }
  return {
    expanded: () => large.open,
    close() {
      album.open = false
      clear()
    },
    async store(source: HTMLCanvasElement, title: string) {
      const blob = await new Promise<Blob | null>((resolve) => source.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Empty frame')
      await albumRequest('readwrite', (s) => s.add({ blob, title }))
      if (album.open) void show(0, true)
    },
  }
}
