import { defineConfig } from 'vite'

export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'nacht.html', 'bilder.html', 'rettung.html'] } },
})
