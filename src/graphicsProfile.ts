import { pixelRatio } from './sharpness.ts'
import { weakGraphics } from './strength.ts'

export type Display = { high: boolean; tier: number; adaptive: boolean }
export type Device = { mobile: boolean; modest: boolean; recovering: boolean; saveData: boolean }

// An explicit desktop preset starts with its final assets. A walk can stream
// surfaces as it goes. In the film swapping them between shots would be visible.
export function compactAssets(device: Device, adaptive: boolean, cinematic: boolean) {
  return device.mobile || device.recovering || device.saveData || (adaptive && (device.modest || !cinematic))
}

// A failed or unavailable timer is not evidence of headroom. Ultra needs
// enough spare time for a larger shadow map and a supersampled final image.
export function measuredTier(ms: number, pixels: number) {
  if (weakGraphics(ms, pixels)) return 0
  return ms > 0 && ms <= Math.min(2.2, (2.2 * 2073600) / pixels) ? 3 : 2
}

export function displayProfile(settings: Display, device: Device, measured: number): Display {
  const { adaptive } = settings
  const automatic = device.modest ? 0 : Math.min(measured, device.mobile ? 2 : 3)
  const tier = adaptive ? automatic : settings.tier
  const high = !device.recovering && settings.high && tier > 0
  return { high, adaptive, tier: high ? tier : 0 }
}

// Bound both the presentation buffer and post-processing histories. The
// simple pass has its own adaptive budget, and photos restore full density.
export function outputRatio(
  dpr: number,
  width: number,
  height: number,
  device: Device,
  profile: Display,
  pressure: number,
  photo: boolean,
) {
  const { high, tier, adaptive } = profile
  const { mobile } = device
  const pixels = Math.max(1, width * height)
  if (device.recovering) return Math.min(1, Math.sqrt(1050000 / pixels))
  const native = pixelRatio(dpr, high, mobile, tier)
  if (!high) {
    if (photo) return native
    return Math.min(native, Math.sqrt((mobile ? 1050000 : 2073600) / pixels))
  }
  const ultra = tier === 3 && (!adaptive || !pressure || photo)
  const density = ultra && !mobile ? Math.max(native, Math.min(dpr * 1.35, 1.5)) : native
  const ceiling = mobile ? (ultra ? 3200000 : 2073600) : ultra ? 8294400 : 5184000
  const budget = adaptive && !photo && pressure === 2 ? Math.min(ceiling, 2073600) : ceiling
  return Math.min(density, Math.sqrt(budget / pixels))
}

export function shadowSize(profile: Display, pressure: number) {
  // Even with shadow rendering off, the film snaps its sun to this grid.
  if (!profile.high) return 1024
  if (profile.adaptive && pressure >= 2) return 1536
  return profile.tier === 3 && !(profile.adaptive && pressure) ? 4096 : profile.tier === 1 ? 1536 : 2048
}

export function allowRefinement(device: Device, profile: Display, pressure: number) {
  if (device.recovering || device.saveData || pressure >= 2) return false
  return profile.high || (profile.adaptive && !device.modest)
}
