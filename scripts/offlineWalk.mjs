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
async function standaloneScript(entry) {
  const bundle = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry, name: 'TitanicGame', formats: ['iife'] },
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
  return output[0].code.replace(/<\/script/gi, '<\\/script')
}
const boardEntry = '<script type="module" src="./src/rescueBoard.ts"></script>'
const boardCode = await standaloneScript('src/rescueBoard.ts')
const board = (await readFile('rettung.html', 'utf8'))
  .replace(/<a id="offlineGame"[^>]*>[^<]*<\/a>/, '')
  .replace('<link rel="icon" href="./star.svg">', '')
  .replace(
    '<a href="./nacht.html">← Nachtmenü</a>',
    '<button id="backToPictures" style="width:auto;margin:0;padding:4px 10px">← Bilderrundgang</button>',
  )
  .replace(
    '<a id="toNight" href="./nacht.html?karte=1" hidden>In 3D weiterspielen →</a>',
    '<span id="toNight" hidden></span>',
  )
  .replace(
    boardEntry,
    () =>
      `<script>document.getElementById('backToPictures').onclick=()=>parent.postMessage('closeRescue','*')</script><script>${boardCode}</script>`,
  )
if (board.includes('./Titanic-Offline.html') || board.includes('./nacht.html') || !board.includes(boardCode))
  throw new Error('Unexpected rescue board markup')
const source = await readFile('bilder.html', 'utf8')
const entry = '<script type="module" src="./src/pictureWalk.ts"></script>'
if (!source.includes(entry)) throw new Error('Missing picture walk entry')
const script = await standaloneScript('src/pictureWalk.ts')
const boardMarkup = JSON.stringify(board).replaceAll('<', '\\u003c')
const switcher = `
<dialog id="offlineBoard" aria-label="Das letzte Boot" style="padding:0;width:100%;height:100dvh;max-width:none;max-height:none;border:0;background:#061522">
  <iframe title="Rettungskarte" style="display:block;width:100%;height:100%;border:0"></iframe>
</dialog>
<script>
  const rescuePanel=document.getElementById('offlineBoard')
  const rescueFrame=rescuePanel.querySelector('iframe')
  window.addEventListener('message',event=>{
    if(event.source===rescueFrame.contentWindow && event.data==='closeRescue')rescuePanel.close()
  })
  document.getElementById('offlineRescue').onclick=()=>{
    rescuePanel.showModal()
    if(!rescueFrame.hasAttribute('srcdoc'))rescueFrame.srcdoc=${boardMarkup}
  }
</script>`
const html = source
  .replace(
    '<title>Fünf Spuren · R.M.S. Titanic</title>',
    '<title>Titanic offline · Bilderrundgang und Rettung</title>',
  )
  .replace('./star.svg', await dataURL('star.svg', 'image/svg+xml'))
  .replace(
    '<a href="./">← Hauptmenü</a>',
    '<button id="offlineRescue" aria-haspopup="dialog" style="font-size:14px;padding:4px 8px">Rettung</button>',
  )
  .replace(
    entry,
    () =>
      `${switcher}<script id="localMedia" type="application/json">${JSON.stringify(media)}</script><script>${script}</script>`,
  )
await writeFile('dist/Titanic-Offline.html', html)
console.log('Standalone picture walk:', Buffer.byteLength(html), 'bytes')
