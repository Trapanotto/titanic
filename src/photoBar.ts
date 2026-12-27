import type { PhotoCamera } from './photo.ts'
import { focals } from './photo.ts'
import { icon } from './icons.ts'

// Controls of the photo mode: focal length, exposure, tilt and shutter.
export function photoBar(root: HTMLElement, touch: boolean, actions: { save(): void; close(): void }) {
  const slider = (id: string, name: string, min: number, max: number, step: number) =>
    `<label><span>${name}<output></output></span><input type="range" data-id="${id}" min="${min}" max="${max}" step="${step}" aria-label="${name}"></label>`
  root.innerHTML =
    '<div class="thirds"></div><div class="plate">' +
    slider('focal', 'Brennweite', 0, 1, 0.005) +
    slider('exposure', 'Belichtung', -2, 2, 0.1) +
    slider('roll', 'Neigung', -30, 30, 0.5) +
    `<div class="shutter"><button data-photo="close" aria-label="Fotomodus beenden">${icon('close')}</button><button data-photo="save" class="release" aria-label="Foto speichern">${icon('camera')}</button></div></div>` +
    (touch
      ? `<div class="lift"><button data-photo-lift="1" aria-label="Kamera heben">${icon('jump')}</button>
          <button data-photo-lift="-1" aria-label="Kamera senken">${icon('jump')}</button></div>
          <p>Ziehen zum Umsehen · Stick zum Bewegen · Pfeile für Höhe · Zwei Finger zoomen</p>`
      : '<p><kbd>W A S D</kbd> bewegen <kbd>Q E</kbd> tiefer · höher <kbd>Mausrad</kbd> Zoom <kbd>Leertaste</kbd> speichern <kbd>H</kbd> Leiste <kbd>P</kbd> zurück</p>')
  const inputs = [...root.querySelectorAll('input')]
  const span = Math.log(focals[1] / focals[0])
  let photo: PhotoCamera | undefined
  let finger: number | undefined
  function stopLift() {
    finger = undefined
    if (photo) photo.lift = 0
  }
  if (touch) {
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-photo-lift]')) {
      button.onpointerdown = (event) => {
        if (!photo || finger !== undefined || event.button !== 0) return
        button.setPointerCapture(event.pointerId)
        finger = event.pointerId
        photo.lift = Number(button.dataset.photoLift)
      }
      const release = (event: PointerEvent) => {
        if (event.pointerId === finger) stopLift()
      }
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = release
    }
    window.addEventListener('blur', stopLift)
    document.addEventListener('visibilitychange', stopLift)
  }
  const show = () => {
    if (!photo) return
    for (const input of inputs) {
      const id = input.dataset.id as 'focal' | 'exposure' | 'roll'
      const value =
        id === 'focal'
          ? Math.log(photo.focal / focals[0]) / span
          : id === 'roll'
            ? (photo.roll * 180) / Math.PI
            : photo.exposure
      input.value = String(value)
      input.parentElement!.querySelector('output')!.textContent =
        id === 'focal'
          ? Math.round(photo.focal) + ' mm'
          : id === 'roll'
            ? Math.round(value) + '°'
            : value.toFixed(1).replace('.', ',') + ' EV'
    }
  }
  for (const input of inputs) {
    const change = () => {
      if (!photo) return
      const v = input.valueAsNumber
      if (input.dataset.id === 'focal') photo.focal = focals[0] * Math.exp(v * span)
      else if (input.dataset.id === 'roll') photo.roll = (v * Math.PI) / 180
      else photo.exposure = v
      show()
    }
    input.oninput = change
    // A double click returns to the middle position.
    input.ondblclick = () => {
      if (!photo || input.dataset.id === 'focal') return
      input.value = '0'
      change()
    }
    // The keys keep steering the camera.
    input.onchange = () => input.blur()
  }
  root.querySelector<HTMLElement>('[data-photo=save]')!.onclick = actions.save
  root.querySelector<HTMLElement>('[data-photo=close]')!.onclick = actions.close
  return {
    show,
    open(camera: PhotoCamera) {
      photo = camera
      root.hidden = false
      root.classList.remove('bare', 'flash')
      show()
    },
    close() {
      stopLift()
      photo = undefined
      root.hidden = true
    },
    // Without the bar and the lines, to judge the picture.
    toggle() {
      stopLift()
      root.classList.toggle('bare')
    },
    flash() {
      root.classList.remove('flash')
      void root.offsetWidth
      root.classList.add('flash')
    },
  }
}
