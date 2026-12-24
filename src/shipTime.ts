// Every clock aboard shows the same time: eight minutes past ten when a visit
// begins. Turns of the hands in radians, clockwise from twelve.
const start = 10 * 3600 + 8 * 60
export const minuteTurn = (t = 0) => ((start + t) / 3600) * 2 * Math.PI
export const hourTurn = (t = 0) => ((start + t) / 43200) * 2 * Math.PI
