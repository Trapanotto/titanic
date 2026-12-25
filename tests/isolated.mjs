import { createServer } from 'vite'
import { spawn } from 'node:child_process'

// A local development build, with test hooks but without mid-tour reloads.
// Keep the production preview and the interactive development port separate.
const port = 5189
const server = await createServer({
  cacheDir: 'node_modules/.vite-qa',
  server: { host: '127.0.0.1', port, strictPort: true, watch: null },
  logLevel: 'error',
})
const selected = process.argv.slice(2)
const suites = [
  'journey',
  'boarding',
  'cabin',
  'guidance',
  'suites',
  'cSuites',
  'ladders',
  'through',
  'doorways',
  'doorHandles',
  'wheelhouseWalk',
  'officers',
  'sightlines',
  'stokeholds',
  'engine',
  'scotch',
  'engineWalk',
  'descent',
  'reception',
  'dDeck',
  'baths',
  'swimming',
  'bathWalk',
  'floorChart',
  'startWalk',
  'lounge',
  'writing',
  'smoking',
  'deckA',
  'gym',
  'bridge',
  'watchWalk',
  'library',
  'motion',
  'mail',
  'galley',
  'infirmary',
  'holds',
  'wireless',
  'purser',
  'second',
  'paris',
]
try {
  await server.listen()
  const env = { ...process.env, URL: 'http://127.0.0.1:' + port + '/' }
  for (const suite of selected.length ? selected : suites) {
    if (!suites.includes(suite)) throw Error('Test fehlt ' + suite)
    console.log('Browserprüfung', suite)
    await new Promise((resolve, reject) => {
      const test = spawn(process.execPath, ['tests/' + suite + '.mjs'], { env, stdio: 'inherit' })
      test.on('error', reject)
      test.on('close', (code) => (code === 0 ? resolve() : reject(new Error('Fehler in ' + suite))))
    })
  }
} finally {
  await server.close()
}
