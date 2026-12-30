// Everything the ship needs before it can sail, with its size in bytes as
// printed by tools/pack.mjs. The loading bar counts what has really arrived.
const sizes = {
  'mobile/atelier.webp': 185252,
  'mobile/backs.webp': 43318,
  'mobile/cabinet.webp': 152434,
  'mobile/cast.webp': 44092,
  'mobile/coats.webp': 106946,
  'mobile/portraits.webp': 75552,
  'mobile/sky.webp': 338948,
  'mobile/trims.webp': 200822,
  'mobile/yard.webp': 83454,

  'sky-small.webp': 1263606,
  'atelier.webp': 831208,
  'yard.webp': 568354,
  'cast.webp': 216990,
  'backs.webp': 221492,
  'portraits.webp': 541464,
  'coats.webp': 627232,
  'trims.webp': 908342,
  'cabinet.webp': 732060,
  'bangor.jpg': 449921,
  'longbridge.jpg': 112342,
  'emigrant.jpg': 142952,
  'landscape.jpg': 128698,
  'sky.webp': 4791918,
  'heads/skin0.webp': 103278,
  'heads/relief0.webp': 61564,
  'heads/skin1.webp': 108748,
  'heads/relief1.webp': 53456,
  'heads/skin2.webp': 80334,
  'heads/relief2.webp': 43420,
  'heads/skin3.webp': 112158,
  'heads/relief3.webp': 64492,
  'heads/skin4.webp': 98478,
  'heads/relief4.webp': 62728,
  'heads/skin5.webp': 99652,
  'heads/relief5.webp': 54788,
  'heads/strands.webp': 49206,
  'heads/eye.webp': 13360,
  'heads/lashes.webp': 12552,
  'heads/light0.bin': 235452,
  'heads/light1.bin': 270634,
  'heads/light2.bin': 206815,
  'heads/light3.bin': 329613,
  'heads/light4.bin': 218268,
  'heads/light5.bin': 318344,
  'heads/light6.bin': 226297,
  'heads/head0.bin': 393345,
  'heads/head1.bin': 376817,
  'heads/head2.bin': 335932,
  'heads/head3.bin': 614320,
  'heads/head4.bin': 363859,
  'heads/head5.bin': 570345,
  'heads/head6.bin': 314024,
}
type File = keyof typeof sizes

declare const __HEAD_DELTA_SIZES__: Partial<Record<File, number>>
const deltas = typeof __HEAD_DELTA_SIZES__ === 'undefined' ? {} : __HEAD_DELTA_SIZES__
Object.assign(sizes, deltas)
export const deltaHead = (name: File) => name in deltas

// Phones and tablets: a finger is the main pointer and nothing can hover.
export const onPhone = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(hover: none) and (pointer: coarse)').matches

function textureGroup(name: File) {
  if (name.startsWith('mobile/')) return 'mobile'
  if (name.endsWith('.webp') && !name.includes('/') && name !== 'sky.webp') return 'desktop'
}

// Share the requests with the decoders even when a browser cannot cache
// preload links. The full outdoor sky and optional portraits come later.
export function requestTextures(group: 'mobile' | 'desktop') {
  for (const name of Object.keys(sizes) as File[]) if (textureGroup(name) === group) void asset(name)
}

const pending = new Map<File, Promise<Blob>>()
const received = new Map<File, number>()
let listener: ((share: number, bytes: number, total: number) => void) | undefined
let progressFrame: number | undefined
function count(name: File, bytes: number) {
  // A retry starts at byte zero. Keep the previous high-water mark until
  // the new stream catches up, without counting any prefix twice.
  const have = received.get(name) ?? 0
  if (bytes <= have) return
  received.set(name, Math.min(bytes, sizes[name]))
  if (listener && progressFrame === undefined) progressFrame = requestAnimationFrame(reportDownload)
}
function reportDownload() {
  progressFrame = undefined
  let have = 0,
    total = 0
  for (const [file, n] of received) {
    have += n
    total += sizes[file]
  }
  listener?.(have / total, have, total)
}
// How long a line may stay silent before the file is asked for again.
const patience = 12000
class Final extends Error {}
// Optional portraits share the connection with the ship. Wait outside the
// inactivity timer so queued requests cannot time out before they even start.
export function portraitBytes() {
  let total = 0
  for (const [name, bytes] of received) if (name.startsWith('heads/')) total += bytes
  return total
}
const portraitLimit = 4
const portraits: (() => void)[] = []
let active = 0
async function download(name: File, batch?: AbortSignal) {
  if (name.startsWith('heads/') && active >= portraitLimit) {
    await new Promise<void>((resume) => portraits.push(resume))
  } else active++
  try {
    // Always return the slot, even if the portrait timed out in the queue.
    if (batch?.aborted) throw new Final(name)
    return await timedDownload(name, batch)
  } finally {
    const next = active <= portraitLimit && portraits.shift()
    if (next) next()
    else active--
  }
}
// A ship texture can still be waiting for a connection while its siblings
// are streaming. Only extend the wait before its first byte, never mid-file.
const lastTextureByte = { mobile: -Infinity, desktop: -Infinity }
async function timedDownload(name: File, batch?: AbortSignal) {
  const stop = new AbortController()
  const group = textureGroup(name)
  let waiting = true
  let last = performance.now()
  const alive = () => {
    last = performance.now()
    waiting = false
    if (group) lastTextureByte[group] = last
  }
  // Check the deadline when it expires instead of replacing a timer per chunk.
  let clock: ReturnType<typeof setTimeout>
  const check = () => {
    const now = performance.now()
    const remaining = last + patience - now
    if (remaining > 0) clock = setTimeout(check, remaining)
    else if (waiting && group && now - lastTextureByte[group] < 2000) clock = setTimeout(check, 2000)
    else stop.abort()
  }
  const cancel = () => stop.abort()
  batch?.addEventListener('abort', cancel)
  clock = setTimeout(check, patience)
  try {
    return await receive(name, stop.signal, alive)
  } finally {
    batch?.removeEventListener('abort', cancel)
    clearTimeout(clock)
  }
}
async function receive(name: File, signal: AbortSignal, alive: () => void) {
  const path = deltaHead(name) ? name.replace('heads/', 'heads/delta/') : name
  const response = await fetch('./' + path, { signal })
  if (!response.ok) {
    const text = name + ' konnte nicht geladen werden (' + response.status + ')'
    // What is not there will not be there in a moment either.
    throw response.status === 404 ? new Final(text) : new Error(text)
  }
  if (!response.body) return response.blob()
  const reader = response.body.getReader(),
    parts: Uint8Array<ArrayBuffer>[] = []
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    alive()
    parts.push(value)
    count(name, (bytes += value.length))
  }
  return new Blob(parts, { type: name.endsWith('jpg') ? 'image/jpeg' : 'image/webp' })
}
export function asset(name: File) {
  return request(name)
}
function request(name: File, batch?: AbortSignal) {
  if (!pending.has(name)) {
    if (!received.has(name)) received.set(name, 0)
    let silent = 0
    const again = (wait: number) => (reason: Error) => {
      if (batch?.aborted || reason instanceof Final || (reason.name === 'AbortError' && ++silent > 1))
        throw reason
      return new Promise((done) => setTimeout(done, wait)).then(() => download(name, batch))
    }
    const file = download(name, batch)
      // A short gap in a mobile connection should not end the voyage.
      .catch(again(900))
      .catch(again(3000))
      .catch(again(8000))
      .then((blob) => {
        count(name, sizes[name])
        return blob
      })
    // A later attempt may ask again.
    file.catch(() => pending.delete(name))
    pending.set(name, file)
  }
  return pending.get(name)!
}
// Preloads and concurrent consumers share the same transfer. Once a decoder
// owns the file, keep only its progress counters, not the compressed payload.
// A fallback decoder receives the same Blob directly.
export async function takeAsset(name: File, batch?: AbortSignal) {
  const file = request(name, batch)
  const blob = await file
  if (pending.get(name) === file) pending.delete(name)
  if (batch?.aborted) throw new Final(name)
  return blob
}
export function watchDownload(tell: typeof listener) {
  // A delayed frame must never overwrite the following loading stage.
  if (progressFrame !== undefined) cancelAnimationFrame(progressFrame)
  progressFrame = undefined
  listener = tell
}
export async function picture(name: File, source?: Blob) {
  const image = new Image()
  // The model tests build rooms without a page. There is nothing to count.
  if (typeof location === 'undefined') {
    image.src = './' + name
    await image.decode()
    return image
  }
  const url = URL.createObjectURL(source ?? (await takeAsset(name)))
  try {
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Small for the menu and for phones. A monitor gets the full one afterwards.
// The sky file holds colours above and their shared exponents below. The
// graphics card multiplies them out in one draw. Doing it there is quick, and
// browsers that blur canvas read-outs for privacy cannot damage the exponents.
export async function skyPicture(size: 'mobile' | 'small' | 'full') {
  const blob = await takeAsset(
    size === 'mobile' ? 'mobile/sky.webp' : size === 'small' ? 'sky-small.webp' : 'sky.webp',
  )
  return createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}
