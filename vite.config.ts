import { defineConfig } from 'vite'
import { deltaHeads } from './tools/heads/delta.mjs'
import { packRoom, type RoomSpots } from './src/spotColumns.ts'

export default defineConfig({
  plugins: [
    deltaHeads(),
    {
      name: 'titanic-room-placements',
      apply: 'build',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('/src/clutterSpots.json')) return
        const rooms: Record<string, RoomSpots> = JSON.parse(source)
        return JSON.stringify(
          Object.fromEntries(Object.entries(rooms).map(([key, room]) => [key, packRoom(room)])),
        )
      },
    },
  ],
  build: { rollupOptions: { input: ['index.html', 'nacht.html', 'bilder.html', 'rettung.html'] } },
})
