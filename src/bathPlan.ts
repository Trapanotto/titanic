export const pitch = 0.97
export const poolRooms = [
  ...Array.from({ length: 13 }, (_, i) => ({
    name: 'Umkleide ' + (i + 1),
    kind: 'changing',
    x: -3.711,
    z: (i - 6) * pitch,
  })),
  ...[2.14, 3.406].map((x, i) => ({ name: 'Dusche ' + (i + 1), kind: 'shower', x, z: 6.018 })),
]

export const bathRooms = [
  { name: 'Kühlraum', x: -3.596, z: -5.683, yaw: 0.391 },
  { name: 'Elektrisches Bad', x: 2.663, z: -9.212, yaw: -0.948 },
  { name: 'Wasch- und Massageraum 1', x: 2.348, z: -4.12, yaw: -1.289 },
  { name: 'Wasch- und Massageraum 2', x: 2.348, z: 0.38, yaw: -1.131 },
  { name: 'Temperierraum', x: 2.117, z: 4.605, yaw: -2.446 },
  { name: 'Heißluftbad', x: 2.254, z: 7.942, yaw: 3.19 },
  { name: 'Dampfbad', x: 4.781, z: 7.938, yaw: 3.161 },
]
