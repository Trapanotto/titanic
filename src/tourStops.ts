import { mailDeckAt, thirdDeckAt } from './mealDoors.ts'
import { bathStops } from './bathStops.ts'
import { sections } from './stokeholds.ts'
import { nearestGate, rooms } from './manifest.ts'
import { place } from './catalog.ts'
import type { Mark } from './navigator.ts'

export type TourStop = Mark & { index: number; name: string; yaw: number; pitch?: number }
const pi = Math.PI

// Points inside a larger location have a specific, walkable approach.
// A direct visit also sets the gaze. Walking there leaves the visitor in control.
const points: [string, string, number, number, number, number][] = [
  ['berths', 'Matrosen · achtere Kojen', -2.34, 6.401, 1.11, -0.185],
  ['berths', 'Waschraum der Matrosen', 2.131, 6.401, -2.647, -0.155],
  ['berths', 'Matrosen · vordere Kojen', -5.575, 0, 2.214, -0.16],
  ['berths', 'Kohlenzieher · erste Wache', 2.049, -6.401, -1.041, -0.21],
  ['berths', 'Kohlenzieher · zweite Wache', -4.671, -6.401, 0.649, -0.18],
  ['steerage', 'Vierbettkabine', -1.677, 5.4864, 1.327, -0.214],
  ['steerage', 'Waschtisch im Vorschiff', -3.616, 1.8288, 1.57, -0.174],
  ['steerage', 'Sechsbettkabine', 1.71, 0, -1.647, -0.192],
  ['steerage', 'Reisetruhen', 2.23, -4.8768, -2.14, -0.275],
  ['steerage', 'Kojen am Vorschiff', -3.64, -5.4864, 1.09, -0.24],
  ['mail', 'Briefsortierung', -0.495, 2.749, 1.149, -0.236],
  ['mail', 'Einschreiben und Waage', -1.693, -2.438, 0.064, -0.486],
  ['mail', 'Paketbuch', 1.536, -2.284, 0.036, -0.405],
  ['mail', 'Postsäcke auf Orlop', 0.018, -5.341, 0.243, -0.15],
  ['mail', 'Kettenzug', 0.16, -7.934, -1.12, -0.114],
  ['store', 'Obst', -2.351, 5.136, 1.512, -0.11],
  ['store', 'Gemüse', 2.268, 4.646, -1.514, -0.152],
  ['store', 'Milch und Butter', -2.408, 0.569, 1.324, -0.171],
  ['store', 'Käse', 2.295, 0.663, -1.092, -0.203],
  ['store', 'Weine', -2.549, -4.719, 1.545, -0.089],
  ['store', 'Mineralwasser', 2.534, -4.813, -1.36, -0.236],
  ['wireless', 'Marconi-Station', 0, 0.4802, 0, -0.282],
  ['wireless', 'Morsetaste', -0.37, 0.332, -0.086, -0.698],
  ['wireless', 'Silent Room', -1.875, 0.622, 0.432, -0.28],
  ['wireless', 'Kojen der Funker', 2.019, 0.378, -0.818, -0.224],
  ['wireless', 'Waschtisch der Funker', 2.266, -0.425, -2.946, -0.191],
  ['purser', 'Auskunftsschalter', 0, 2.69, 0, -0.057],
  ['purser', 'Rohrpost', -1.072, 1.464, 0, -0.285],
  ['purser', 'Brieffächer', 2.16, -1.765, 0, -0.144],
  ['purser', 'Zahlmeisterbüro', 2.154, -1.824, 1.553, -0.24],
  ['purser', 'Schreibtisch des Zahlmeisters', -1.47, -1.559, -0.22, -0.376],
  ['restaurant', 'Restaurantempfang', -0.16, 18.831, 0, -0.093],
  ['restaurant', 'Tisch für zwei', -0.025, 1.38, 1.56, -0.46],
  ['restaurant', 'Schiebetüren zum Café', -4.35, 0, 1.57, 0],
  ['restaurant', 'Küche des Restaurants', 2.1, 11.66, -1.57, -0.1],
  ['restaurant', 'Anrichte des Restaurants', -2.1, 11.66, 1.57, -0.1],
  ['paris', 'Fensterplatz', 0, 6.8, 1.29, -0.28],
  ['paris', 'Erker', -0.24, 3.85, -1.05, -0.16],
  ['paris', 'Restaurantdurchgang', 0.46, 0, -1.571, -0.05],
  ['paris', 'Anrichte im Café', 0, -6.83, 0, -0.1],
  ['second', 'Lange Tafeln', 2.229, 6.24, -1.168, -0.171],
  ['second', 'Eichenfenster', 11.522, 0.021, -1.879, 0.054],
  ['second', 'Anrichte und Spiegel', 1.829, 0.112, 0.632, -0.117],
  ['third', 'Frühstückskarte', 1.42, 13.18, 0.708, -0.202],
  ['third', 'Stühle am Quergang', -3.84, 8.43, 1.29, -0.19],
  ['third', 'Treppe zur Scotland Road', 0, -6.56, 3.141592653589793, -0.426],
  ['third', 'Achterer Speisesaal', 3.84, 13.94, -0.52, -0.13],
  ['bridge', 'Steuerrad', 0, 1.017, 0, -0.27],
  ['bridge', 'Ruderhaus', 0, place('bridge').length / 2 + 2.76, 0, -0.24],
  ['bridge', 'Maschinentelegraf', -3.473, -0.474, 0.932, -0.569],
  ['bridge', 'Kartentisch', -2.496, 0.41, pi, -0.569],
  ['bridge', 'Brückennock', -9.58, 0.752, 1.008, -0.145],
  ['gym', 'Fahrrad', 0.538, 4.162, -pi / 2, -0.412],
  ['gym', 'Rudergerät', -1.253, 2.096, 0, -0.412],
  ['gym', 'Mechanisches Pferd', 0.682, -5.679, -pi / 2, -0.412],
  ['gym', 'Mechanisches Kamel', -1.737, 5.573, 0, -0.412],
  ['gym', 'Schautafeln', 0.256, 0.104, -1.482, 0.067],
  ['lounge', 'Marmorkamin', 0.142, -7.668, 0.179, 0.04],
  ['lounge', 'Gebogene Bücherwand', -0.14, -5.009, 3.162, 0.036],
  ['lounge', 'Großer Leuchter', -0.222, -1.109, 0.41, 0.677],
  ['writing', 'Sekretär', 3.9, -2.75, 0, -0.47],
  ['writing', 'Kaminuhr', -2.85, 0.043, pi / 2, 0.082],
  ['smoking', 'Kohlenfeuer', 0.45, -6.716, 0.367, -0.519],
  ['smoking', 'Spieltisch', -4.491, -2.886, -1.981, -0.435],
  ['veranda', 'Café an Backbord', -6.673, -3.471, 3.101, -0.093],
  ['veranda', 'Café an Steuerbord', 6.622, -2.535, -2.284, -0.093],
  ['veranda', 'Achtere Cafépromenade', 6.722, -5.86, 1.58, -0.093],
  ['library', 'Lesepult', -6.782, 1.524, pi / 2, -0.337],
  ['library', 'Bücherschrank', 0.034, -3.426, 0.009, -0.094],
  ['library', 'Konsolspiegel', 2.294, 4.822, 3.135, -0.056],
  ['engine', 'Manöverstand', 0.241, 6.254, -1.207, -0.023],
  ['engine', 'Kurbeltrieb', 0.122, 1.875, -1.545, 0.305],
  ['engine', 'Kreuzkopf', -9.781, 6.29, -1.141, 0.216],
  ['bridge', 'Dampfpfeife', 11.772, -0.93, 0, -0.32],
  ['promenade', 'Hund an Backbord', 6.95, -11.96, 0, -0.6],
  ['promenade', 'Kreisel an Steuerbord', 5, 12, pi - 0.53, -0.7],
  ['mail', 'Katze am Sortiertisch', 1.23, 3.1, -pi / 2, -0.7],
  ['reception', 'Flügel im Empfangssalon', -11.68, -3.984, 0.072, -0.239],
  ['dining', 'Speisekarte am Buffet', 1.024, -9.02, 0, -0.48],
]
export const tourStops: TourStop[] = [
  ...bathStops,
  ...points.map(([id, name, x, z, yaw, pitch], i) => ({
    id,
    name,
    x,
    z,
    yaw,
    pitch,
    goal:
      id === 'promenade'
        ? nearestGate(1, id, x, Math.sign(z))
        : rooms.find(
            (c) =>
              c.target === id &&
              (id !== 'mail' || c.deck === mailDeckAt({ x, z })) &&
              (id !== 'third' || c.deck === thirdDeckAt({ x, z })),
          )!,
    index: bathStops.length + i,
    precise: true,
    tier: 0,
    label: name,
  })),
]
// Each working face has its own bearing and an approachable centre door.
for (const { n, single, centres, gate, barrel } of sections.slice(1))
  for (const [i, x] of centres.entries())
    for (const side of single ? [1] : [1, -1]) {
      const name = 'Feuerstand ' + n + '.' + (i + 1) + (single ? '' : side === 1 ? ' vorn' : ' achtern')
      tourStops.push({
        id: 'boilers',
        name,
        label: name,
        goal: gate,
        index: tourStops.length,
        x,
        z: side * (barrel + (single ? 1.211 : 1.717)),
        yaw: side === 1 ? 0 : pi,
        pitch: single ? -0.32 : -0.224,
        tier: 0,
        precise: true,
      })
    }
