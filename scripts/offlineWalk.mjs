// Bundle the same picture games into a single file. No service worker or
// background downloads are needed on the regular GitHub Pages site.
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'
const dataURL = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile('public/' + path)).toString('base64')
const media = {}
for (const id of ['stairs', 'dining', 'wireless', 'bridge', 'boat']) {
  media[id] = await dataURL('rundgang/' + id + '.jpg', 'image/jpeg')
}
for (const name of ['wood', 'china', 'paper', 'bell', 'wave1']) {
  media[name] = await dataURL('audio/' + name + '.mp3', 'audio/mpeg')
}
const bundle = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'src/pictureWalk.ts', name: 'TitanicWalk', formats: ['iife'] },
    minify: true,
  },
})
const { output } = Array.isArray(bundle) ? bundle[0] : bundle
if (
  output.length !== 1 ||
  output[0].type !== 'chunk' ||
  output[0].imports.length ||
  output[0].dynamicImports.length
)
  throw new Error('Offline walk must contain one self-contained script')
const source = await readFile('bilder.html', 'utf8')
const entry = '<script type="module" src="./src/pictureWalk.ts"></script>'
if (!source.includes(entry)) throw new Error('Missing picture walk entry')
const script = output[0].code.replace(/<\/script/gi, '<\\/script')
const html = source
  .replace('./star.svg', await dataURL('star.svg', 'image/svg+xml'))
  .replace('<a href="./">← Hauptmenü</a>', '<span>Offline</span>')
  .replace(
    entry,
    () =>
      `<script id="localMedia" type="application/json">${JSON.stringify(media)}</script><script>${script}</script>`,
  )
await writeFile('dist/Titanic-Offline.html', html)
console.log('Standalone picture walk:', Buffer.byteLength(html), 'bytes')
