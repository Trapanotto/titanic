/** Small helpers shared by the pages without 3D. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const draw = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
export const icon = {
  close: draw('<path d="M6 6l12 12M18 6L6 18"/>'),
  menu: draw('<path d="M4 8h16M4 16h16"/>'),
  back: draw('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  next: draw('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
  undo: draw('<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>'),
  redo: draw('<path d="M16 5l4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3"/>'),
  again: draw('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3.5v4h-4"/>'),
}

/** Dark glass dialog with a title and a close button. `html` comes from this project only. */
export function sheet(title: string, html: string, two = false) {
  const dialog = document.createElement('dialog')
  dialog.className = 'sheet'
  dialog.innerHTML = `<header><h2 tabindex="-1" autofocus></h2><button class="round" data-close aria-label="Schließen">${icon.close}</button></header><div class="body${two ? ' two' : ''}">${html}</div>`
  document.body.append(dialog)
  const head = dialog.querySelector('h2')!
  let outside = false
  dialog.onpointerdown = e => { outside = e.target === dialog && !inside(e) }
  dialog.addEventListener('click', e => { if (outside && e.target === dialog && !inside(e)) dialog.close(); outside = false })
  const inside = (e: MouseEvent) => { const r = dialog.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close()
  const s = {
    dialog,
    get: <T extends HTMLElement = HTMLButtonElement>(id: string) => dialog.querySelector<T>('#' + id)!,
    title(text: string) { head.textContent = text; dialog.setAttribute('aria-label', text) },
    open() { if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0 } },
    close: () => dialog.close(),
    focus: () => head.focus(),
  }
  s.title(title)
  return s
}
export function button(text: string, on: () => void, cls = 'b') {
  const b = document.createElement('button')
  b.className = cls; b.textContent = text; b.onclick = on
  return b
}
/** A plain key press, not a shortcut of the browser. */
export const plain = (e: KeyboardEvent) => !(e.altKey || e.ctrlKey || e.metaKey || e.isComposing)
export const count = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many)
export function save(name: string, url: string) {
  const a = document.createElement('a')
  a.download = name; a.href = url; a.click()
}
