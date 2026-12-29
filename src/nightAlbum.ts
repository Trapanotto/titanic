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
  let keys: IDBValidKey[] = []
  let index = 0,
    revision = 0,
    url = ''
  function clear() {
    revision++
    if (url) URL.revokeObjectURL(url)
    url = ''
    image.removeAttribute('src')
    download.removeAttribute('href')
    el('albumView').hidden = true
  }
  async function show(position: number, reload = false) {
    clear()
    const current = revision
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
      index = Math.max(0, Math.min(keys.length - 1, position))
      const picture: Picture = await albumRequest('readonly', (s) => s.get(keys[index]))
      if (current !== revision) return
      url = URL.createObjectURL(picture.blob)
      image.src = download.href = url
      image.alt = picture.title
      download.download = 'Titanic-Album-' + keys[index] + '.png'
      prev.disabled = index === 0
      next.disabled = index === keys.length - 1
      status.textContent = index + 1 + ' / ' + keys.length + ' · ' + picture.title
      el('albumView').hidden = false
    } catch {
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
      if (current === revision)
        status.textContent = 'Bild konnte nicht gelöscht werden. Öffne das Album erneut.'
    }
  }
  return {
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
