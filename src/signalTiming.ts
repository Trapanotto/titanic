// Real seconds. Both the film and the interactive night use the same shell.
export const climb = 1.9
export const lasting = 5
export const signalDuration = climb + lasting

// The distress signals from the starboard bridge wing: a shell that climbs,
// bursts with a loud report and throws out white stars that sink slowly. One
// table drives the sparks, the light on the ship and the sound. There were about
// eight, the last before collapsible C left. The film shows every other one.
type Rocket = { launch: number; burst: number; x: number; y: number; z: number }
// The height is the height above the bridge. The real ones went far higher, out
// of every picture that still shows the ship.
export const rockets: Rocket[] = [
  [23.3, -9, 45, 8],
  [29.6, -4, 58, 12],
  [35, -5, 32, 9],
  [40, 4, 52, 10],
].map(([launch, x, y, z]) => ({ launch, burst: launch + climb, x, y, z }))
