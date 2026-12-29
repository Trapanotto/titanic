import { Night } from './night.ts'

export const scenes = {
  library: { title: 'Der Lesesalon', at: 15, hint: 'Öffne das Gästebuch und ordne die Lesezeichen zu.' },
  deck: {
    title: 'Lichter am Horizont',
    at: 58,
    hint: 'Suche mit dem Fernglas nach einem Dampfer. B öffnet das Glas, G richtet es aus.',
  },
  boat: {
    title: 'Im Rettungsboot',
    at: 64,
    hint: 'Beobachte die Notrakete beim Ablegen und rudere mit der Gruppe.',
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
