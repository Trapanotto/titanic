import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  cacheDir: '.vite',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rolldownOptions: { input: ['index.html', 'bilder.html', 'rettung.html'] } },
  server: { host: '127.0.0.1' },
})
