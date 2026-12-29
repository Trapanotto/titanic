import { Zip, ZipPassThrough } from 'three/addons/libs/fflate.module.js'

// Feed one original PNG at a time. Already compressed images need no second compression.
export async function albumArchive(
  keys: IDBValidKey[],
  read: (key: IDBValidKey) => Promise<{ blob: Blob; title: string }>,
  progress: (count: number) => void,
  signal: AbortSignal,
) {
  const parts: Blob[] = []
  let complete = false
  const archive = new Zip((error, bytes, final) => {
    if (error) throw error
    parts.push(new Blob([bytes]))
    complete = final
  })
  const list: string[] = []
  let size = 0
  try {
    for (const key of keys) {
      signal.throwIfAborted()
      const { blob, title } = await read(key)
      size += blob.size
      // Avoid overflowing classic ZIP's 32-bit offsets or 16-bit file count.
      if (size > 4_000_000_000 || keys.length > 65530) throw new RangeError('Album too large')
      const name = 'Titanic-Album-' + key + '.png'
      const file = new ZipPassThrough(name)
      archive.add(file)
      const bytes = new Uint8Array(await blob.arrayBuffer())
      signal.throwIfAborted()
      file.push(bytes, true)
      list.push(name + ' · ' + title)
      progress(list.length)
    }
    const index = new ZipPassThrough('Bildverzeichnis.txt')
    archive.add(index)
    index.push(new TextEncoder().encode(list.join('\r\n')), true)
    archive.end()
    if (!complete) throw new Error('Incomplete archive')
    return new Blob(parts, { type: 'application/zip' })
  } catch (error) {
    archive.terminate()
    throw error
  }
}
