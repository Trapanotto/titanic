// Limit the 3D pass, never the CSS viewport, controls or exported photographs.
export function sceneRatio(ratio: number, width: number, height: number, mobile: boolean, level: number) {
  const pixels = Math.max(1, width * height)
  const ceiling = mobile ? 1050000 : 2073600
  const base = Math.min(ratio, mobile ? 1.5 : 2, Math.sqrt(ceiling / pixels))
  const pressure = level >= 2 ? 0.72 : level === 1 ? 0.86 : 1
  return base * pressure
}

export function modestDevice(cores: number, ram?: number) {
  return (cores > 0 && cores <= 4) || (ram !== undefined && ram > 0 && ram <= 4)
}

export function limitedHardware() {
  const device = navigator as Navigator & { deviceMemory?: number }
  return modestDevice(device.hardwareConcurrency, device.deviceMemory)
}

// A Linux laptop with integrated graphics can report
// eight threads and plenty of RAM while sharing its GPU with the desktop.
// Decide before preloading any desktop textures or creating a WebGL context.
export function lightTour(threads: number, platform: string, search: string) {
  return (
    new URLSearchParams(search).get('schnell') === '1' ||
    (threads > 0 && threads <= 8 && /^Linux (x86_64|i[3-6]86)$/i.test(platform))
  )
}

export function limitedTour() {
  return limitedHardware() || lightTour(navigator.hardwareConcurrency, navigator.platform, location.search)
}
