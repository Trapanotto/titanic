/** Orders of the watch at the helm. */
export const orders = [
  { course: 45, text: 'Nordost, 045°. Richte die rote Spitze auf die Marke.' },
  { course: 350, text: 'Drehe auf 350°. Der kürzere Weg führt über Nord.' },
  { course: 20, text: 'Vom letzten Kurs 30° nach Steuerbord (rechts).' },
  { course: 315, text: 'Vom letzten Kurs 65° nach Backbord (links).' },
]
export const degrees = (v: number) => String(v).padStart(3, '0') + '°'
/** Shortest turn that is still missing; negative to port. */
export const offCourse = (round: number, heading: number) => ((orders[round].course - heading + 540) % 360) - 180
