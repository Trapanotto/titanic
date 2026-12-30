import { defineConfig } from 'vite'
import { deltaHeads } from './tools/heads/delta.mjs'

export default defineConfig({
  plugins: [deltaHeads()],
  build: { rollupOptions: { input: ['index.html', 'nacht.html', 'bilder.html', 'rettung.html'] } },
})
