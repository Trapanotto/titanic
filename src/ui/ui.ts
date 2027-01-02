const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
export interface Group { legend: string; options: { label: string; value: string }[]; value?: string; pick: (v: string) => void }

type Child = Node | string | null | undefined | false
/** Small DOM helper: el('button.b.main', { onclick }, 'Text'). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t) as HTMLElement
  if (cls.length) e.className = cls.join(' ')
  for (const [k, v] of Object.entries(props)) if (k in e && !k.startsWith('aria')) (e as unknown as Record<string, unknown>)[k] = v; else if (v !== undefined && v !== false) e.setAttribute(k, String(v))
  for (const c of kids) if (c) e.append(c)
  return e as HTMLElementTagNameMap[K]
}
/** Row of a list: title, small second line, optional mark at the right. */
export const row = (title: string, sub: string, on: () => void, mark = '') => el('button.row', { onclick: on }, el('span', {}, title, sub ? el('small', {}, sub) : null), mark ? el('b', {}, mark) : null)

/** The whole interface: one line of text, one action, one sheet. */
export class Ui {
  private sayLeft = 0
  private goalKey = ''
  private placeTimer = 0
  private useLabel = ''
  private sayDone: (() => void) | null = null
  /** Called by the action button. */
  onUse: () => void = () => {}

  constructor() {
    $('use').addEventListener('click', () => this.onUse())
    // A click beside the sheet closes it; a decision wants an answer.
    const d = $<HTMLDialogElement>('sheet')
    d.addEventListener('click', e => { if (e.target === d) d.close() })
  }
  /** Current objective, stays visible. `sub` is a small second line (e.g. ship's time). */
  goal(text: string | null, sub = '') {
    const g = $('goal'), key = text + '|' + sub
    if (key === this.goalKey) return
    this.goalKey = key
    if (text !== null) { g.textContent = text; if (sub) { const i = document.createElement('i'); i.textContent = sub; g.append(i) } }
    g.classList.toggle('on', text !== null)
  }
  /** Subtitle. Resolves when it disappears. */
  say(who: string, text: string, seconds = Math.max(2.6, text.length * 0.062)) {
    this.sayDone?.()
    const s = $('say')
    s.textContent = ''
    if (who) { const b = document.createElement('b'); b.textContent = who + '  '; s.append(b) }
    s.append(text); s.classList.add('on')
    this.sayLeft = seconds
    return new Promise<void>(done => { this.sayDone = () => { this.sayDone = null; done() } })
  }
  /** Subtitles run on game time, a pause keeps them. */
  tick(dt: number) { if (this.sayLeft > 0 && (this.sayLeft -= dt) <= 0) this.hush() }
  hush() { this.sayLeft = 0; $('say').classList.remove('on'); this.sayDone?.() }
  /** Name of a place, fades by itself. */
  place(name: string) {
    const p = $('place')
    clearTimeout(this.placeTimer)
    p.textContent = name; p.classList.add('on')
    this.placeTimer = window.setTimeout(() => p.classList.remove('on'), 2200)
  }
  use(label: string | null) {
    if ((label ?? '') === this.useLabel) return
    this.useLabel = label ?? ''
    const b = $('use')
    b.hidden = !label
    if (label) { b.textContent = ''; const k = document.createElement('kbd'); k.textContent = 'E'; b.append(k, label) }
  }
  /** Direction marker at a screen position (px) or hidden. */
  mark(x: number, y: number, on: boolean) {
    const m = $('mark')
    m.style.opacity = on ? '.95' : '0'
    if (on) m.style.transform = `translate(${x}px,${y}px)`
  }
  /** Fade to dark and back. */
  fade(on: boolean, seconds = 0.45) {
    const f = $('fade')
    f.style.transitionDuration = `${seconds}s`
    f.style.opacity = on ? '1' : '0'
    return new Promise<void>(r => setTimeout(r, seconds * 1000))
  }
  progress(v: number | null) {
    const b = $('bar')
    b.style.opacity = v === null ? '0' : '1'
    if (v !== null) b.style.transform = `scaleX(${v})`
  }
  /** Small list of choices. Resolves to the index or -1. */
  choose(title: string, options: string[]) {
    const d = $<HTMLDialogElement>('choice')
    d.textContent = ''
    const h = document.createElement('h2'); h.textContent = title
    const rows = document.createElement('div'); rows.className = 'rows'
    d.append(h, rows)
    if (document.pointerLockElement) document.exitPointerLock()
    return new Promise<number>(done => {
      let pick = -1
      options.forEach((o, i) => { const b = document.createElement('button'); b.className = 'b'; b.textContent = o; b.onclick = () => { pick = i; d.close() }; rows.append(b) })
      d.onclose = () => done(pick)
      d.showModal()
    })
  }
  get modal() { return !!document.querySelector('dialog[open]') }
  sheet(title: string, groups: Group[], actions: { label: string; main?: boolean; on: () => void }[], closed: () => void) {
    const d = $<HTMLDialogElement>('sheet')
    if (d.open) { d.close(); return }
    d.textContent = ''
    const h = document.createElement('h2'); h.textContent = title; d.append(h)
    for (const g of groups) {
      const f = document.createElement('fieldset'), l = document.createElement('legend'), s = document.createElement('div')
      l.textContent = g.legend; s.className = 'seg'; f.append(l, s)
      for (const o of g.options) {
        const b = document.createElement('button')
        b.textContent = o.label
        if (g.value !== undefined) b.setAttribute('aria-pressed', String(o.value === g.value))
        b.onclick = () => {
          if (g.value !== undefined) s.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)))
          g.pick(o.value)
        }
        s.append(b)
      }
      d.append(f)
    }
    const rows = document.createElement('div'); rows.className = 'rows'
    for (const a of actions) { const b = document.createElement('button'); b.className = a.main ? 'b main' : 'b'; b.textContent = a.label; b.onclick = () => { d.close(); a.on() }; rows.append(b) }
    d.append(rows)
    d.onclose = closed
    d.showModal()
    rows.querySelector('button')?.focus()
  }
  /** Told when the first panel opens and the last one has closed. */
  onPanel: (open: boolean) => void = () => {}
  private panelDone: (() => void) | null = null
  private paneled = false
  private next: (() => void) | null = null
  /** Close the panel and go on when everything is back in place. */
  leave(then?: () => void) { this.next = then ?? null; $<HTMLDialogElement>('sheet').close() }
  /**
   * Dialog with free content. A panel opened from a panel takes its place; `back` adds a way back.
   * Resolves when it is closed or replaced.
   */
  panel(title: string, fill: (root: HTMLElement, close: () => void) => void, back?: () => void): Promise<void> {
    const d = $<HTMLDialogElement>('sheet'), was = d.open
    this.panelDone?.()
    if (!this.paneled) { this.paneled = true; this.onPanel(true) }
    d.textContent = ''
    const head = el('header', {}, back ? el('button.icon', { onclick: back, 'aria-label': 'Zurück' }, '‹') : null, el('h2', {}, title), el('button.icon', { onclick: () => d.close(), 'aria-label': 'Schließen' }, '×'))
    const root = el('div.body')
    d.append(head, root)
    return new Promise<void>(done => {
      this.panelDone = () => { this.panelDone = null; done() }
      d.onclose = () => { if (d.open) return; const go = this.next; this.next = null; this.paneled = false; this.panelDone?.(); this.onPanel(false); go?.() }
      fill(root, () => d.close())
      if (!was) { if (document.pointerLockElement) document.exitPointerLock(); d.showModal(); 
        // The Esc that opened the panel must not close it again.
        let fresh = true
        const old = () => { fresh = false }
        addEventListener('keydown', old, { capture: true, once: true }); setTimeout(old, 300)
        d.oncancel = e => { if (fresh) e.preventDefault() }
      }
      d.scrollTop = 0
    })
  }
  closeSheet() { for (const id of ['sheet', 'choice']) { const d = $<HTMLDialogElement>(id); if (d.open) d.close() } }
  /** Closing card. */
  end(lines: string[], buttons: { label: string; main?: boolean; on: () => void }[]) {
    const e = $('end')
    e.textContent = ''
    const box = document.createElement('div')
    for (const l of lines) { const p = document.createElement('p'); p.textContent = l; box.append(p) }
    const go = document.createElement('div'); go.className = 'go'
    for (const a of buttons) { const b = document.createElement('button'); b.className = a.main ? 'b main' : 'b'; b.textContent = a.label; b.onclick = () => { e.hidden = true; a.on() }; go.append(b) }
    e.append(box, go); e.hidden = false
    go.querySelector('button')?.focus()
  }
  showMenu(on: boolean) { $('menu').classList.toggle('off', !on); $('hud').hidden = on; $('end').hidden = true }
  hud(on: boolean) { $('hud').style.opacity = on ? '1' : '0' }
  /** Message in the menu; `again` offers to reload the page. */
  fail(text: string, again = true) {
    this.progress(null)
    $('view').classList.remove('on')
    const p = document.querySelector('#menu p')!
    p.textContent = text
    const go = document.querySelector<HTMLElement>('#menu .go')!, b = document.createElement('button')
    b.className = 'b main'; b.textContent = 'Neu laden'; b.onclick = () => location.reload()
    go.textContent = ''; if (again) go.append(b)
    // The click that failed may have captured the mouse, or be about to.
    const free = () => { if (document.pointerLockElement) document.exitPointerLock() }
    free(); document.addEventListener('pointerlockchange', free)
  }
}
