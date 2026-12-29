import { preferences, readLocal, savedView } from './preferences.ts'

// Only identifiers are needed here. Importing the mission routes also loads
// room geometry and the renderer. The catalogue test keeps this list in sync.
export const missionIds = [
  'post',
  'wache',
  'funk',
  'proviant',
  'heizer',
  'baeder',
  'training',
  'bruecke',
  'uhr',
  'gepaeck',
  'service',
  'maschine',
] as const

export function returnMenu() {
  const progress = readLocal('missions') as Record<string, { done?: unknown }> | null
  const done = missionIds.filter((id) => progress?.[id]?.done === true).length
  return {
    label: savedView(readLocal('view'))?.label,
    count: done + ' / ' + missionIds.length,
    sound: preferences(readLocal('settings'), false).sound,
  }
}
