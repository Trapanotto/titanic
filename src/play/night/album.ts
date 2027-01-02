/** Photo album, kept in this browser (IndexedDB of the previous version, so old pictures are still there). */
import { el } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { file } from './logbook.ts'

type Picture = { blob: Blob; title: string }
/** Resolves after the transaction, so that a full disk never looks like success. */
async function ask<T>(mode: IDBTransactionMode, request: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((ok, no) => {
    const o = indexedDB.open('titanic.night.album', 1)
    o.onupgradeneeded = () => o.result.createObjectStore('photos', { autoIncrement: true })
    o.onerror = () => no(o.error); o.onsuccess = () => ok(o.result)
  })
  try {
    return await new Promise<T>((ok, no) => {
      const tx = db.transaction('photos', mode), r = request(tx.objectStore('photos'))
      tx.onabort = () => no(tx.error); tx.oncomplete = () => ok(r.result)
    })
  } finally { db.close() }
}
export const png = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('PNG'))), 'image/png'))
export const shelve = async (c: HTMLCanvasElement, title: string) => { const blob = await png(c); await ask('readwrite', s => s.add({ blob, title })) }
/** Button that puts a picture into the album once. */
export function keepButton(_n: Night, c: HTMLCanvasElement, title: string) {
  const b = el('button.b', { onclick: async () => {
    b.disabled = true; b.textContent = 'Wird gesichert …'
    try { await shelve(c, title); b.textContent = 'Im Album' } catch { b.disabled = false; b.textContent = 'Album nicht verfügbar. Noch einmal?' }
  } }, 'Ins Album')
  return b
}

export function showAlbum(n: Night, back?: () => void) {
  let url = '', gone = false
  const stop = new AbortController()
  return n.open('Fotoalbum', async root => {
    const status = el('p.dim', { role: 'status' }, 'Album wird geöffnet …')
    root.append(status)
    let keys: IDBValidKey[], at = 0
    const chosen = new Map<IDBValidKey, Picture>()
    try { keys = (await ask('readonly', s => s.getAllKeys())).reverse() } catch { status.textContent = 'Auf das Album kann gerade nicht zugegriffen werden.'; return }
    if (gone) return
    const empty = () => root.replaceChildren(el('p', {}, 'Noch keine Bilder. Im Menü der Nacht öffnet „Foto“ die Kamera.'))
    if (!keys.length) return empty()
    const img = el('img', { draggable: false }), sheet = el('div.body'), pack = el('p.dim', { role: 'status' })
    img.style.cssText = 'width:100%;border-radius:8px;touch-action:pan-y;cursor:zoom-in'
    let now: Picture | null = null, sure = false, turn = 0
    const show = async (i: number) => {
      const me = ++turn
      at = Math.max(0, Math.min(keys.length - 1, i)); sure = false
      let p: Picture
      try { p = await ask('readonly', s => s.get(keys[at])) as Picture } catch { status.textContent = 'Das Bild kann nicht gelesen werden.'; return }
      if (gone || me !== turn) return
      now = p
      if (url) URL.revokeObjectURL(url)
      url = URL.createObjectURL(p.blob); img.src = url; img.alt = p.title
      status.textContent = `${at + 1} von ${keys.length} · ${p.title}`
      prev.disabled = at === 0; next.disabled = at === keys.length - 1
      del.textContent = 'Löschen'; pick.textContent = chosen.has(keys[at]) ? 'Nicht aufs Blatt' : 'Aufs Erinnerungsblatt'; pick.disabled = !chosen.has(keys[at]) && chosen.size === 3
    }
    const prev = el('button', { onclick: () => show(at - 1), 'aria-label': 'Voriges Bild' }, '‹'), next = el('button', { onclick: () => show(at + 1), 'aria-label': 'Nächstes Bild' }, '›')
    const del = el('button', { onclick: async () => {
      if (!sure) { sure = true; del.textContent = 'Wirklich löschen?'; return }
      try { await ask('readwrite', s => s.delete(keys[at])) } catch { status.textContent = 'Löschen nicht möglich.'; return }
      chosen.delete(keys[at]); keys.splice(at, 1); keys.length ? void show(at) : empty()
    } }, 'Löschen')
    const pick = el('button', { onclick: async () => {
      if (!now) return
      const k = keys[at]; chosen.has(k) ? chosen.delete(k) : chosen.set(k, now)
      void show(at); sheet.replaceChildren()
      if (!chosen.size) return
      try {
        const { souvenir } = await import('./triptych.ts'), size = chosen.size
        const blob = await souvenir([...chosen.values()], n.ctx.q.tier === 0, () => gone || chosen.size !== size)
        if (!blob || gone) return
        const s = el('img', { alt: 'Erinnerungsblatt' }), u = URL.createObjectURL(blob); s.onload = () => URL.revokeObjectURL(u); s.src = u; s.style.cssText = 'width:100%;border-radius:8px'
        sheet.replaceChildren(s, el('button.b', { onclick: () => file('Titanic-Erinnerungsblatt.png', blob) }, `Blatt sichern · ${size} von 3 Bildern`))
      } catch { sheet.replaceChildren(el('p.dim', {}, 'Das Blatt kann nicht gezeichnet werden.')) }
    } }, '')
    // A tap enlarges, a swipe turns the page.
    let x0 = 0
    img.onpointerdown = e => { x0 = e.clientX }
    img.onpointerup = e => { const d = e.clientX - x0; if (Math.abs(d) > 42) void show(at + (d < 0 ? 1 : -1)); else if (Math.abs(d) < 6) void img.requestFullscreen?.().catch(() => {}) }
    root.onkeydown = e => { if (e.key === 'ArrowLeft') void show(at - 1); if (e.key === 'ArrowRight') void show(at + 1) }
    const zip = el('button.b', { onclick: async () => {
      zip.disabled = true
      try {
        const { albumArchive } = await import('./archive.ts')
        const blob = await albumArchive([...keys], k => ask('readonly', s => s.get(k)) as Promise<Picture>, i => { pack.textContent = `${i} von ${keys.length} gepackt` }, stop.signal)
        file('Titanic-Fotoalbum.zip', blob); pack.textContent = 'Entpacken und Fotoalbum.html öffnen.'
      } catch (e) { if (!gone) pack.textContent = e instanceof RangeError ? 'Das Album ist zu groß. Sichere die Bilder einzeln.' : 'Das Packen ist fehlgeschlagen.' }
      zip.disabled = false
    } }, 'Ganzes Album sichern (ZIP)')
    root.replaceChildren(img, status, el('div.seg', {}, prev, next, del), el('button.b', { onclick: () => now && file(`Titanic-Album-${String(keys[at])}.png`, now.blob) }, 'Dieses Bild sichern'), pick, sheet, zip, pack)
    pick.className = 'b'
    await show(0)
  }, back).finally(() => { gone = true; stop.abort(); if (url) URL.revokeObjectURL(url) })
}
