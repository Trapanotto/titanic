// Generated placement coordinates have millimetre precision. Store each
// column as integer multiples of its grid spacing to keep repeats together.
type Rows = number[][]
export type RoomSpots = { used: Rows; tops: Rows; floors: Rows; seats: Rows }
type Columns = Record<keyof RoomSpots, number[][]>

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a)
}

export function packRoom(room: RoomSpots) {
  function columns(rows: Rows) {
    if (!rows.length) return []
    if (rows.some((row) => row.length !== rows[0].length)) throw new Error('Inconsistent placement columns')
    return rows[0].map((_, j) => {
      const values = rows.map((row) => {
        const value = Math.round(row[j] * 1000)
        if (value / 1000 !== row[j]) throw new Error('Unexpected placement precision')
        return value
      })
      const step = values.reduce(gcd, 0) || 1
      return [step, ...values.map((value) => value / step)]
    })
  }
  return JSON.stringify({
    used: columns(room.used),
    // The placement loop skips chairs before making any random choices.
    tops: columns(room.tops.filter((row) => !row[4])),
    floors: columns(room.floors),
    seats: columns(room.seats),
  })
}

export function unpackRoom(text: string): RoomSpots {
  const room: Columns = JSON.parse(text)
  function rows(columns: number[][]) {
    if (!columns.length) return []
    return Array.from({ length: columns[0].length - 1 }, (_, i) =>
      columns.map((column) => (column[i + 1] * column[0]) / 1000),
    )
  }
  return { used: rows(room.used), tops: rows(room.tops), floors: rows(room.floors), seats: rows(room.seats) }
}
