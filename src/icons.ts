const icons: Record<string, string> = {
  ticket: '<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2M7 10h4m-4 4h3"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  compass:
    '<circle cx="12" cy="12" r="9.4"/><path d="M7.6 16.4l2.6-6.2 6.2-2.6-2.6 6.2zM10.2 10.2l3.6 3.6"/>',
  play: '<path d="M6 4.8Q6 3 7.7 4l12 7q1.6 1 0 2l-12 7Q6 21 6 19.2Z"/>',
  pause: '<path stroke-width="3" d="M8 5v14M16 5v14"/>',
  map: '<path d="M2.5 5l6-2 7 2 6-2v16l-6 2-7-2-6 2zM8.5 3v16m7-14v16"/>',
  keys: '<rect x="1.4" y="5" width="21.2" height="14" rx="2.4"/><path d="M5 9h.2M8.5 9h.2M12 9h.2M15.5 9h.2M19 9h.2M5 12.2h.2M8.5 12.2h.2M12 12.2h.2M15.5 12.2h.2M19 12.2h.2M8 15.3h8"/>',
  book: '<path d="M12 6Q7 3 2 4.5v14Q7 17 12 20q5-3 10-1.5v-14Q17 3 12 6v14"/>',
  settings:
    '<path d="M10 2h4l.59 2.5 2 .95 2.4-1.01 2.06 3.2-1.79 2.02.09 2.26L22 13v3l-2.91.68-1.3 1.74.54 2.1-3.8 1.34-1.55-2.05h-2l-1.55 2.05-3.8-1.34.54-2.1-1.3-1.74L2 16v-3l2.65-1.08.09-2.26L2.95 7.64l2.06-3.2 2.4 1.01 2-.95Z"/><circle cx="12" cy="12" r="3.4"/>',
  camera:
    '<path d="M3 8q0-1.500 1.500-1.500H8L9.500 4h5L16 6.500h3.500Q21 6.500 21 8v10q0 1.500-1.500 1.500h-15Q3 19.500 3 18z"/><circle cx="12" cy="13" r="4"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM15.8 8.4a5 5 0 010 7.2M18.5 5.6a9 9 0 010 12.8"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6l-6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  jump: '<path d="M6 13l6-6 6 6M6 19l6-6 6 6"/>',
  hand: '<path d="M9 12V5.2a1.6 1.6 0 013.2 0V11m0-1.4a1.6 1.6 0 013.2 0V12m0-.9a1.6 1.6 0 013.1 0V15q0 6-6 6-4 0-5.600-3.200L4.200 13.600a1.600 1.600 0 012.700-1.700L9 14.500"/>',
  back: '<path d="M3 12h18M11 4l-8 8 8 8"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M5 5l14 14M5 19L19 5"/>',
  moon: '<path d="M19 16A9 9 0 018 4a9.1 9.1 0 1012 12Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',
  sunset:
    '<path d="M2 18h20M6 22h12M7 14.500a5 5 0 0110 0M12 3v3M4 7.500l2 2M20 7.500l-2 2M2 14.500h2M20 14.500h2"/>',
  orbit: '<path d="M2 15q5-3 10 0t10 0M2 19q5-3 10 0t10 0M5 13l-2-3h18l-2 4M7 10V6h10v4m-6-4V3h2v3"/>',
}
export const icon = (name: string) =>
  '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">' +
  icons[name] +
  '</svg>'
export function initIcons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((b) => {
    if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon!))
    if (b.ariaLabel) b.title = b.ariaLabel
  })
  let pattern = '<circle r="23"/><circle r="26"/>'
  for (let i = 0; i < 48; i++)
    pattern += '<path transform="rotate(' + 7.5 * i + ')" d="M0 23V' + (i % 3 ? 21 : 19) + '"/>'
  for (let i = 0; i < 8; i++)
    pattern +=
      '<g transform="rotate(' +
      i * 45 +
      ') scale(' +
      (i % 2 ? 0.59 : 1) +
      ')"><path fill="currentColor" d="M0 0V-34L-4 -4Z"/><path d="M0 0V-34L4 -4Z"/></g>'
  document.querySelector('#rose')!.innerHTML = pattern
}
