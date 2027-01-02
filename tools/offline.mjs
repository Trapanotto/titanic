/**
 * Builds dist/Titanic-Offline.html: picture walk and rescue board in one file that needs no network.
 *   node tools/offline.mjs [--out FILE]
 * Pictures come from public/bilder (WebP, large); sounds are synthesised.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { build } from 'vite'
import { stops } from '../src/pages/bilder/stops.ts'

const out = process.argv[process.argv.indexOf('--out') + 1 || Infinity] ?? 'dist/Titanic-Offline.html'
const data = async (path, type) => `data:${type};base64,` + (await readFile(path)).toString('base64')
/** One script without imports; lazy parts are folded in. */
async function script(entry) {
  const made = await build({
    configFile: false, publicDir: false, logLevel: 'error', base: './',
    build: { write: false, target: 'es2022', modulePreload: false, rolldownOptions: { input: entry, output: { format: 'iife', codeSplitting: false } } },
  })
  const { output } = Array.isArray(made) ? made[0] : made
  if (output.length !== 1 || output[0].type !== 'chunk' || output[0].imports.length || output[0].dynamicImports.length) throw new Error(entry + ' must become a single script')
  return output[0].code.replace(/<\/script/gi, '<\\/script')
}
const css = (await readFile('src/pages/pages.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').trim()
const font = await data('public/title.woff2', 'font/woff2')
/** Every replacement has to hit, otherwise the page has changed and this script must follow. */
const swap = (html, pairs) => pairs.reduce((h, [from, to]) => {
  if (!h.includes(from)) throw new Error('Not found: ' + from)
  return h.replace(from, () => to)
}, html)
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c')
async function page(file, entry, media, more = '') {
  return swap(await readFile(file, 'utf8'), [
    ['./title.woff2', font],
    ['<link rel="icon" href="./star.svg">', `<link rel="icon" href="${await data('public/star.svg', 'image/svg+xml')}">`],
    ['<link rel="stylesheet" href="./src/pages/pages.css">', `<style>${css}</style>`],
    [`<script type="module" src="./${entry}"></script>`, `${more}<script id="localMedia" type="application/json">${json(media)}</script><script>${await script(entry)}</script>`],
  ])
}
const media = {}
for (const { id } of stops) media[id] = await data(`public/bilder/${id}-1600.webp`, 'image/webp')
const board = await page('rettung.html', 'src/pages/rettung/main.ts', {})
const html = swap(await page('bilder.html', 'src/pages/bilder/main.ts', media, `<dialog id="offlineBoard" aria-label="Das letzte Boot"><iframe title="Das letzte Boot"></iframe></dialog>
<script>{const d=document.getElementById('offlineBoard'),f=d.firstElementChild
addEventListener('rettung',()=>{d.showModal();if(!f.hasAttribute('srcdoc'))f.srcdoc=${json(board)}})
addEventListener('message',e=>{if(e.source===f.contentWindow&&e.data==='rettung-zu')d.close()})}</script>`), [
  ['<title>Bilderrundgang · Titanic 1912</title>', '<title>Titanic offline · Bilderrundgang und Rettung</title>'],
])
if (/(?:src|href)="\.\//.test(html.replaceAll(/<script[\s\S]*?<\/script>/g, '').replace('href="./"', ''))) throw new Error('A file reference is left')
await mkdir(dirname(out), { recursive: true })
await writeFile(out, html)
console.log(`${out}: ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB`)
