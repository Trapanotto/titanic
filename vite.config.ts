import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  cacheDir: '.vite',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1' },
})
