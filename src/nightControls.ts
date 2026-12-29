export function nightControls(raw: unknown) {
  const stored = raw as Record<string, unknown> | null
  const speed = stored?.speed
  return {
    walk: stored?.walk === true,
    right: stored?.right === true,
    turn: stored?.turn === true,
    large: stored?.large === true,
    tap: stored?.tap === true,
    speed: typeof speed === 'number' && speed >= 0.5 && speed <= 2 ? speed : 1,
  }
}

// A small resting zone keeps an off-centre thumb from moving the traveller.
// Remap the remaining radius continuously and keep diagonal walking at full speed.
export function stickInput(dx: number, dy: number, radius: number) {
  const distance = Math.hypot(dx, dy)
  const rest = radius * 0.14
  if (distance <= rest || radius <= 0) return { x: 0, y: 0 }
  const scale = Math.min(1, (distance - rest) / (radius - rest)) / distance
  return { x: dx * scale, y: -dy * scale }
}
