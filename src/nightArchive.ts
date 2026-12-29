import { Zip, ZipPassThrough } from 'three/addons/libs/fflate.module.js'

function gallery(entries: { name: string; title: string }[]) {
  const cards = entries.map(({ name, title }, i) => {
    const caption = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return `<figure><a href="${name}" aria-labelledby="title-${i}"><img src="${name}" alt="" loading="lazy"></a>
    <figcaption id="title-${i}"><span>№ ${String(i + 1).padStart(2, '0')}</span>${caption}</figcaption></figure>`
  })
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'; base-uri 'none'">
<title>Die letzte Nacht · Mein Fotoalbum</title>
<style>
*{box-sizing:border-box}
body{background:#081929;color:#f6e8cb;font:1rem/1.5 Georgia,serif;margin:auto;padding:clamp(14px,4vw,64px);max-width:1500px}
header{text-align:center;border-block:1px solid #ad8657;padding:1.4em 0;margin-bottom:2em}
small,span{font:600 .8rem/1.6 system-ui;color:#e1bb7d;letter-spacing:.15em}
h1{font-size:clamp(2rem,6vw,4rem);font-weight:400;margin:.16em 0}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:1.5em;align-items:start}
figure{margin:0;padding:12px;background:#efe3c7;color:#302318;box-shadow:0 8px 20px #02081466}
a{display:block;background:#0c1823}
a:focus-visible{outline:4px solid #b45124;outline-offset:3px}
img{display:block;width:100%;height:clamp(260px,39vh,460px);object-fit:contain}
figcaption{padding:12px 4px 2px;overflow-wrap:anywhere}
span{display:block;color:#82532d}
@media print{body{background:white;color:black;padding:0}header{margin-bottom:12px}small{color:#473929}main{display:block}figure{break-inside:avoid;box-shadow:none;border:1px solid #725631;margin-bottom:14px}img{height:80mm}}
</style></head>
<body><header><small>R.M.S. TITANIC · APRIL 1912</small><h1>Die letzte Nacht</h1>
Mein Fotoalbum · ${entries.length} ${entries.length === 1 ? 'Aufnahme' : 'Aufnahmen'}</header>
<main>${cards.join('\n')}</main></body></html>`
}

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
  const list: { name: string; title: string }[] = []
  let size = 0
  try {
    for (const key of keys) {
      signal.throwIfAborted()
      if (typeof key !== 'number' || !Number.isSafeInteger(key) || key < 1)
        throw new Error('Invalid photo ID')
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
      list.push({ name, title })
      progress(list.length)
    }
    signal.throwIfAborted()
    function addText(filename: string, text: string) {
      const file = new ZipPassThrough(filename)
      archive.add(file)
      file.push(new TextEncoder().encode(text), true)
    }
    addText('Bildverzeichnis.txt', list.map(({ name, title }) => name + ' · ' + title).join('\r\n'))
    addText('Fotoalbum.html', gallery(list))
    archive.end()
    if (!complete) throw new Error('Incomplete archive')
    return new Blob(parts, { type: 'application/zip' })
  } catch (error) {
    archive.terminate()
    throw error
  }
}
