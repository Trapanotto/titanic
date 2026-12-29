import { Night } from './night.ts'

export const scenes = {
  library: {
    memory: 'readers',
    title: 'Der Lesesalon',
    at: 15,
    hint: 'Öffne das Gästebuch und ordne die Lesezeichen zu.',
  },
  deck: {
    memory: 'steamer',
    title: 'Lichter am Horizont',
    at: 58,
    hint: 'Suche mit dem Fernglas nach einem Dampfer. B öffnet das Glas, G richtet es aus.',
  },
  boat: {
    memory: 'rowed',
    title: 'Im Rettungsboot',
    at: 64,
    hint: 'Nach dem Ablegen führen sechs Ruderschläge zum Epilog. Halte Ausschau nach der Notrakete.',
  },
}
export type SceneStart = keyof typeof scenes

// A vignette starts its own journal instead of attributing skipped actions
// to the player. It uses the same save and replay format as a full trip.
export function startScene(id: SceneStart, duration: number) {
  const game = new Night(duration)
  game.advanceTo(scenes[id].at)
  game.journal = []
  game.jacket = true
  let yaw = 0,
    pitch = -0.13
  if (id === 'library') {
    game.player = { x: -4.85, z: 4.25 }
    yaw = Math.PI
    pitch = -0.46
    game.remember('library')
  } else {
    game.bell = true
    game.alarmAge = 10
    if (id === 'deck') {
      game.player = { x: -4, z: -21 }
      yaw = 0.67
      game.remember('deck')
    } else {
      game.player = { x: -8, z: -16 }
      game.mustered = true
      game.rowing = true
      game.act()
      yaw = -Math.PI / 2
      pitch = -0.23
    }
  }
  return { game, yaw, pitch, lantern: false }
}

export const sceneIds = Object.keys(scenes) as SceneStart[]
export function completedScenes(previous: unknown, game: Night) {
  return sceneIds.filter(
    (id) =>
      (Array.isArray(previous) && previous.includes(id)) ||
      game.journal.some((entry) => entry.key === scenes[id].memory),
  )
}

export function sceneIllustration(id: SceneStart) {
  const ink = '#0c2234',
    gold = '#f4d395'
  const sea = `<path fill="#315870" d="M0 54H100V94H0Z"/>
    <path stroke="#87adba" stroke-width="1.3" d="M2 61h16m61 1h17M8 72h25m26 4h31M20 83h15m10-3h12m-20-11h24M70 86h12"/>
    <path stroke="${gold}" d="M14 15h4m-2-2v4m58 3h5m-2.5-2.5v5M42 9h2M59 26h2M11 39h2M32 28h2"/>`
  const pictures = {
    library: `<rect width="100" height="94" fill="#4e3327"/>
      <path d="M3 0v39h94V0" stroke="#bc8155" stroke-width="4"/>
      <path d="M11 31V4m9 27V8m10 23V3m10 28V7m19 24V0m12 31V6m11 25V3m9 28V8" stroke="#843e36" stroke-width="7"/>
      <path d="M15 31V2m10 29V9m11 22V6m27 25V4m14 27V8m11 23V5" stroke="#42716b" stroke-width="6"/>
      <circle cx="50" cy="23" r="13" fill="#ffe4a8"/>
      <path fill="#184e47" stroke="${gold}" d="M30 23Q33 5 50 5T70 23Z"/>
      <path stroke="${gold}" stroke-width="3" d="M50 32v23M4 37H96"/>
      <path d="M8 53Q28 45 50 56Q72 45 92 53L96 83Q74 76 50 86Q26 76 4 83Z" fill="#fff1ce" stroke="#b88e58" stroke-width="2"/>
      <path d="M50 56V85M14 59q12-4 29 1m-29 6q12-4 29 1m-29 6q12-4 29 1" stroke="#946745" fill="none"/>
      <path d="M68 51l3 35 5-6 5 5-4-35" fill="#94372e"/>`,
    deck:
      sea +
      `<path stroke="${gold}" stroke-width="1.2" d="M20 49V25m-5 6h10m52 16V30m-5 5h10"/>
      <path d="M6 46h85l-8 11H16Z M24 46V39H65V46M33 39v-6h12v6" fill="${ink}" stroke="#85aaba"/>
      <path d="M50 39V27h9v12" fill="#a6573c"/><path d="M50 28h9" stroke="${ink}" stroke-width="4"/>
      <path stroke="${gold}" stroke-width="2.6" stroke-dasharray="2 3" d="M28 43h34m-46 7h60"/>
      <circle cx="20" cy="25" r="2" fill="#fff6dd"/>`,
    boat:
      sea +
      `<path stroke="#f8e6c4" d="M51 9v10m0 9v9m-14-14h9m9 0h10M41 13l7 7m6 6 7 7m-20 0 7-7m6-6 7-7"/>
      <circle cx="51" cy="23" r="3" fill="white"/>
      <path fill="${ink}" d="M32 58v-9q5-9 10 0v9m11 0v-9q5-9 10 0v9"/><g fill="${ink}"><circle cx="37" cy="44" r="4"/><circle cx="58" cy="44" r="4"/></g>
      <path fill="#b47b47" stroke="${gold}" stroke-width="2" d="M9 54Q50 60 91 54L79 68H20Z"/>
      <path stroke="#ffe2aa" stroke-width="3" d="M31 52L55 76M56 52L80 76"/>`,
  }
  return `<svg viewBox="0 0 100 94" aria-hidden="true" style="background:linear-gradient(#0a1b30,#49697b)">${pictures[id]}</svg>`
}
