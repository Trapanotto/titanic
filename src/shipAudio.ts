import { Sound } from './sound.ts'

// Keep the audio context unlock synchronous with the first user gesture.
export const audio = new Sound()
