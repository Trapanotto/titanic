// Keep native buttons and Tab order. The first Enter only leaves the search
// field, so dismissing a phone keyboard never jumps to another room.
export function directoryKeys(finder: HTMLInputElement, found: HTMLElement) {
  const modified = (e: KeyboardEvent) => e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey
  finder.onkeydown = (e) => {
    if (modified(e) || (e.key !== 'ArrowDown' && e.key !== 'Enter')) return
    const first = found.querySelector('button')
    if (!first) return
    e.preventDefault()
    first.focus()
  }
  found.onkeydown = (e) => {
    if (modified(e) || !(e.target instanceof HTMLButtonElement)) return
    const button = e.target
    if (e.key === 'Enter' && e.repeat) e.preventDefault()
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const row = button.closest('.destination') ?? button
    // The pagination button is a row of its own.
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (row === button) return
      const next = e.key === 'ArrowLeft' ? button.previousElementSibling : button.nextElementSibling
      if (next instanceof HTMLButtonElement) next.focus()
      return
    }
    const up = e.key === 'ArrowUp'
    const next = up ? row.previousElementSibling : row.nextElementSibling
    if (!next) {
      if (up) finder.focus()
      return
    }
    if (next instanceof HTMLButtonElement) return next.focus()
    // A visitor already at a destination has no walking button. Never
    // substitute the plus button just because it occupies the same column.
    const action = button.hasAttribute('data-walk')
      ? '[data-walk]'
      : button.matches('.add-stop')
        ? '.add-stop'
        : 'button'
    const target = next.querySelector<HTMLButtonElement>(action) ?? next.querySelector('button')
    target?.focus()
  }
}
