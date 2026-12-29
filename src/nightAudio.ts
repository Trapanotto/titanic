import { clamp, launches, type Night } from './night.ts'

// Wind reaches the stairs through the open hatch. Below deck the sound of
// water rises with local flooding, even after the ship's engines stop.
export function nightLevels(game: Night, seconds: number) {
  const outside = clamp((-game.player.z - 1) / 10)
  const nearSea = game.aboard >= 0 ? clamp((game.minutes - launches[game.aboard]) / 3) : 0
  const flood = clamp(game.water / 0.85)
  const gust = 0.78 + 0.14 * Math.sin(seconds * 0.39) + 0.08 * Math.sin(seconds * 1.13)
  const swell = 0.85 + 0.15 * Math.cos(seconds * 0.72)
  const engine = clamp(1 - game.minutes / 14) * (1 - 0.75 * outside)
  const wind = outside * gust * (1 - 0.35 * nearSea)
  const sea = (0.09 + outside * 0.37 + nearSea * 0.54) * swell
  const wash = Math.max(flood, nearSea * 0.55) * (1 - 0.35 * swell)
  return [engine, wind, sea, wash]
}

export function soundLocation(game: Night) {
  if (game.afloat) return 'afloat'
  if (game.aboard >= 0) return game.minutes >= launches[game.aboard] ? 'lowering' : 'waiting'
  if (game.water > 0.1) return 'flood'
  return game.player.z <= -10.3 ? 'deck' : 'inside'
}

export class NightCues {
  private location: ReturnType<typeof soundLocation>
  private next: number
  private wave = 0
  constructor(game: Night, seconds: number) {
    this.location = soundLocation(game)
    this.next = seconds + 7
  }
  update(game: Night, seconds: number) {
    const here = soundLocation(game)
    if (here !== this.location) {
      this.location = here
      this.next = seconds + 6
      if (here === 'afloat' || here === 'flood') return { name: 'splash', gain: 0.42 }
      if (here === 'lowering') return { name: 'creak', gain: 0.46 }
    }
    if (seconds < this.next) return
    // Real-time spacing prevents a burst of sounds after skipping ship time.
    this.next = seconds + 9 + 3 * Math.sin(seconds)
    if (here === 'inside' || here === 'flood') {
      return { name: game.minutes >= 112 ? 'creak' : 'wood', gain: game.minutes >= 112 ? 0.24 : 0.13 }
    }
    this.wave = (this.wave % 4) + 1
    return { name: 'wave' + this.wave, gain: here === 'afloat' ? 0.33 : 0.18 }
  }
}

export function soundCaption(name: string, game: Night) {
  switch (name) {
    case 'impact':
      return 'Ein dumpfer Stoß geht durch den Rumpf'
    case 'creak':
      return soundLocation(game) === 'lowering' ? 'Die Seile knarren' : 'Holz knarrt'
    case 'wood':
      return 'Die Planken knacken'
    case 'bell':
      return 'Die Glocke im Gang läutet'
    case 'paper':
      return 'Papier raschelt'
    case 'dip':
      return game.aboard >= 0 ? 'Die Ruder tauchen ein' : ''
    case 'splash':
      return game.afloat ? 'Das Boot trifft aufs Wasser' : 'Wasser schwappt herein'
    default:
      return name.startsWith('wave') ? 'Wellen schlagen gegen die Bordwand' : ''
  }
}
