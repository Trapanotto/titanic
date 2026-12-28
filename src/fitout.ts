import { deskStyle } from './keepsakes.ts'
import { barber } from './lowerBarber.ts'
import { dutyFit } from './dutyCabins.ts'
import { commanders } from './navigationFittings.ts'
import { officerDetails } from './officerCabins.ts'
import { bedJoinery, washJug, washPanel, travelPiece, wallLinen } from './cabinBerths.ts'
import { dressBerth } from './cabinLinen.ts'
import { deskTrim, lampTrim, scuttle, sofaTrim, wardrobe } from './cabinHardware.ts'
import { serviceFit, serviceLining } from './serviceFit.ts'
import { boatFittings } from './boatFittings.ts'
import { cabinWindow, lightSource } from './insidePane.ts'
import { collar } from './lightOpenings.ts'
import { washroom } from './washroom.ts'
import { galley } from './galley.ts'
import { infirmary } from './infirmary.ts'
import { holds } from './holds.ts'
import { Craft, brass, cream, half, light, dayglass, rng, sides } from './craft.ts'
import { fittings } from './lodging.ts'
import { chinaBasin } from './basin.ts'
import { palm } from './botany.ts'
import { bed, chair, desk, cushionForBerth, table } from './furniture.ts'
import { depthScale, type Room } from './manifest.ts'
import { appointments } from './appointments.ts'
import { luggage } from './joinery.ts'
import { props } from './clutterProps.ts'
import { nightstand, washFront, sofaArms } from './cabinStorage.ts'
import { workshop } from './workshops.ts'
import { flooring } from './floors.ts'
import { foldingBasin } from './foldingBasin.ts'
import { galvanised } from './cabinBerths.ts'

export function roomLining(kind: string, title = '') {
  // Oak in both smoking rooms, white enamel in the general room.
  if (kind === 'mess' && title.endsWith('Klasse')) return '0'
  if (kind === 'mess' && title.startsWith('Gemeinschaft')) return 0xe9e4d7
  if (kind === 'class2') return 0xf1e9d6
  if (kind === 'class3') return 0xe4e1d8
  if (kind.startsWith('duty-')) return kind === 'duty-club' ? '1' : 0xe9e4d7
  const service = serviceLining(kind)
  if (service !== undefined) return service
  if (['electric', 'work', 'coal', 'cargo', 'tank', 'deckchairs', 'casing'].includes(kind)) return '16/2/1'
  if (['wash', 'galley', 'pantry', 'crew', 'hospital', 'linen', 'cold', 'crewmess'].includes(kind))
    return 0xe9e4d7
}

// Local coordinates are measured from the centre of the threshold, looking into the room.
export function roomSide(c: Room) {
  if (c.deck === 3 && c.number === 41) return -1
  const rand = rng(c.number * 731 + Math.floor(c.x * 1193) + c.deck * 31)
  rand()
  return rand() > 0.5 ? 1 : -1
}
export function deskOffset(c: Room) {
  return roomSide(c) * Math.min(0.109, Math.max(0.049, 1.657 - c.w / 2))
}
export function fit(
  c: Room,
  k: Craft,
  lit: boolean,
  block: (x: number, z: number, w: number, d: number) => void,
  running = false,
  made = false,
) {
  const factor = depthScale(c)
  if (factor !== 1) {
    const equipment = new Craft()
    fit(
      { ...c, depth: undefined },
      equipment,
      lit,
      (x, z, w, d) => block(x, z * factor, w, d * factor),
      running,
      made,
    )
    k.merge(equipment, 0, 0, 0, 0, 1, factor)
    return
  }
  const { kind, w, number, deck } = c
  const feature = fittings(c)
  const rand = rng(number * 731 + Math.floor(c.x * 1193) + deck * 31)
  const W = w / 2 - 0.065,
    first = ['class1', 'suite', 'officers'].includes(kind)
  const wood = first ? (number % 3 === 0 ? '1' : '31') : kind === 'crew' ? 0x6b675f : '20'
  const fabric = [0x31565a, 0x823d32, 0x8d6b39, 0x43614b, 0x523748][Math.floor(rand() * 5)]
  const ice = kind === 'cold' || c.title === 'Privatbad des Kapitäns'
  // A rich corridor can border either class. Keep its gilded wall finish
  // on the public face of the bulkhead only.
  if (kind === 'class2' || kind === 'class3') {
    const paint = roomLining(kind)!
    const halfWall = w / 2 - 0.56
    for (const s of sides) {
      k.box(paint, s * (0.56 + halfWall / 2), 1.273, -0.054, halfWall, 2.546, 0.015)
      for (let j = 1; j <= 6; j++) k.box(paint, s * (W - 0.001), 1.274, -0.65 * j, 0.029, 2.54, 0.046)
    }
    k.box(paint, 0, 2.31, -0.054, 1.12, 0.47, 0.015)
  }
  k.box(
    ice
      ? '11/3/4'
      : kind === 'officers'
        ? flooring('plain', w - 0.11, 4.48)
        : first
          ? number % 2
            ? '30/2/3'
            : '9/2/3'
          : kind === 'class2'
            ? flooring('plain', w - 0.11, 4.48)
            : ['class3', 'crew', 'crewmess', 'mess'].includes(kind)
              ? flooring('composition', w - 0.11, 4.48)
              : '10/2/3',
    0,
    0.011,
    -2.31,
    w - 0.11,
    0.02,
    4.48,
  )
  const opening = lightSource(c)
  if (opening === 'skylight') {
    k.put(collar(0.332, 0.291), brass, [0, 2.524, -3.285], [1, 1, 0.046], [half, 0, 0])
    k.tube(dayglass, 0, 2.488, -3.285, 0.296, 0.029)
    k.ring(brass, 0, 2.474, -3.285, 0.296, 0.027, half)
    for (let j = -3; j <= 3; j++) {
      const h = Math.sqrt(0.29 ** 2 - (j * 0.07) ** 2)
      k.rod(brass, [-h, 2.469, -3.285 + j * 0.07], [h, 2.469, -3.285 + j * 0.07], 0.006)
    }
  } else if (opening === 'window') {
    cabinWindow(k, c)
  } else if (opening === 'porthole') {
    k.put(collar(0.33, 0.268), brass, [0, 1.64, -4.488], [1, 1, 0.132])
    k.tube(dayglass, 0, 1.64, -4.416, 0.272, 0.017, 1, 36, 0, half)
    scuttle(k)
    for (const s of sides) {
      if (first)
        for (let j = 0; j < 6; j++)
          k.tube(
            number % 2 ? '33/1/2' : '26/1/3',
            s * (0.52 + j * 0.058),
            1.63,
            -4.315 + 0.037 * (j % 2),
            0.058,
            1.48,
          )
    }
    if (first) k.rod(brass, [-0.99, 2.4, -4.34], [0.99, 2.4, -4.34], 0.026)
  } else if (deck < 6 && !first && kind !== 'class3' && !roomLining(kind, c.title)) {
    k.box('1', 0, 1.63, -4.477, 1.18, 0.83, 0.092)
    k.box('12', 0, 1.63, -4.42, 1.05, 0.71, 0.033)
  }
  lampTrim(k, first)
  k.tube(brass, 0, 2.385, -2.15, 0.12, 0.122)
  k.ball(lit ? light : cream, 0, 2.29, -2.15, 0.143, 0.16, 0.143)
  k.ring(brass, 0, 2.327, -2.15, 0.153, 0.013, half)
  if (commanders(c, k, block, lit, running) || serviceFit(c, k, block)) return
  if (kind.startsWith('duty-')) return dutyFit(c, k, block)
  if (kind === 'barber') return barber(c, k, block)
  if (['tank', 'deckchairs', 'engineers', 'crewmess'].includes(kind)) return boatFittings(c, k, block)
  if (kind === 'hospital') return infirmary(c, k, block)
  if (kind === 'galley' || kind === 'pantry') return galley(c, k, block)
  function bureau(dx = 0) {
    const writing = new Craft()
    desk(writing, 0, -4.03, lit)
    deskTrim(writing)
    // The chair projects into the room only at the centre of the desk.
    block(dx, -4.002, 1.72, 0.804)
    block(dx, -3.218, 0.52, 0.584)
    for (let i = 0; i < 4; i++)
      writing.box(cream, 0.046 * i, 0.807 + i * 0.006, -3.95, 0.27, 0.006, 0.204, i * 0.22)
    writing.ring(brass, -0.63, 1.115, -4.03, 0.18, 0.009, half)
    writing.ring(brass, -0.63, 1.312, -4.03, 0.121, 0.008, half)
    writing.tube(0x152923, 0.671, 0.914, -4.094, 0.064, 0.186)
    writing.rod(brass, [0.671, 0.9, -4.094], [0.577, 1.29, -4.071], 0.007)
    k.merge(writing, dx)
  }
  function cupboard(s: number, z: number) {
    const x = (W - 0.293) * s
    const mirror = kind === 'class2' || kind === 'suite'
    wardrobe(k, x, z, s, mirror)
    k.box(wood, x, 1.018, z, 0.544, 2, 0.888)
    k.box(first ? '2' : wood, x - s * 0.283, 1.048, z, 0.04, 1.79, 0.782)
    k.ball(brass, x - s * 0.344, 1.044, z + (mirror ? 0.368 : 0.278), mirror ? 0.025 : 0.038)
    k.box(wood, x, 2.04, z, 0.593, 0.073, 0.924)
    block(x, z, 0.61, 0.94)
  }
  if (kind.startsWith('class') || ['officers', 'crew'].includes(kind)) {
    const s = roomSide(c)
    if (deck === 0 && kind === 'officers') officerDetails(k, c, s)
    rand()
    const bunk = ['crew', 'class3', 'class2'].includes(kind)
    const pair = ['crew', 'class3'].includes(kind)
    for (const a of pair ? sides : [s]) {
      const x = a * (W - 0.53)
      const shift = first ? 0 : 0.302
      bed(k, x, -2.28 + shift, bunk, 1, kind === 'class3', kind === 'crew' ? galvanised : undefined)
      bedJoinery(k, x, -2.28 + shift, kind)
      block(x, -2.28 + shift, 0.982, 2.062)
      for (const y of bunk ? [0.4, 1.39] : [0.51]) {
        dressBerth(k, x, y, -2.28 + shift, kind, number + (a + 1) + (y > 1 ? 1 : 0))
      }
      if (!first && (a === s || kind === 'class3')) {
        const height = a === s ? 1.39 : 0.4
        travelPiece(k, x, height + 0.159, -2.06 + shift, number + deck + (a + 1))
      }
    }
    if (first) {
      appointments(k, W, s, running, lit, number, feature.pullman, kind === 'officers')
      if (c.dir !== c.side || feature.skylight) {
        k.box('31', 0, 1.681, -4.392, 1.434, 0.932, 0.088)
        k.box(brass, 0, 1.681, -4.337, 1.303, 0.834, 0.026)
        k.box('5', 0, 1.681, -4.311, 1.254, 0.783, 0.028)
        for (const q of sides) k.box('31', q * 0.213, 1.681, -4.282, 0.044, 0.797, 0.041)
        for (const q of sides) k.ball(brass, 0.676 * q, 1.679, -4.321, 0.024)
      }
      block((W - 0.29) * s, -0.69, 0.59, 0.91)
      // Offset the desk just enough to walk past the chair on the sofa
      // side. On C deck the inner bedpost limits the available offset.
      const offset = deskOffset(c)
      bureau(offset)
      const cabinet = nightstand(k, s, W, offset, wood)
      block(cabinet.x, cabinet.z, cabinet.width, cabinet.depth)
      if (!feature.pair && !(feature.sofa && made)) {
        const casework = new Craft()
        luggage(casework, 0, 0, 0, rand() > 0.5)
        k.merge(casework, -s * (W - 0.449), 0.67, -2.04, s * half)
      }
      // What stands on the desk says who lives here: a reader, a family, a
      // businessman or somebody who has hardly unpacked.
      const habit = deskStyle(c)
      const stand = (item: Craft, x: number, z: number, yaw: number) =>
        k.merge(item, offset + x, 0.888, -4.03 + z, yaw)
      if (kind === 'class1' && number) {
        stand(props.letters(), -0.275, 0.09, -0.16)
        k.tube(0x912b24, offset - 0.275, 0.914, -3.94, 0.019, 0.006)
      }
      if (habit === 1) {
        stand(props.photographs(), 0.37, 0, -0.35)
        stand(props.bookBlue(), 0.1, -0.09, 0.5)
      }
      if (habit === 2) {
        stand(props.ledger(), 0.34, 0.05, -0.2)
        stand(props.keys(), 0.1, -0.1, 0.9)
      }
      if (habit === 3) stand(props.hatBlue(), 0.36, 0, 0.6)
      for (let i = 0; i < (habit ? 0 : 4); i++) {
        k.box(i % 2 ? '1' : fabric, offset + 0.378, 0.909 + i * 0.042, -4.03, 0.249, 0.042, 0.173, 0.077 * i)
        k.box(cream, offset + 0.378, 0.909 + i * 0.042, -4.025, 0.236, 0.032, 0.174, 0.077 * i)
      }
    } else if (kind === 'class3') {
      washPanel(k, !!opening)
      block(0, -4.248, 1.38, 0.456)
    } else if (kind === 'class2') {
      foldingBasin(k)
      wallLinen(k)
      block(0, -4.2, 0.72, 0.6)
    } else {
      k.box(wood, 0, 0.45, -4.114, 1.31, 0.855, 0.654)
      k.box(cream, 0, 0.923, -4.114, 1.41, 0.091, 0.68)
      washFront(k, wood, false)
      chinaBasin(k, 0.161, 0.974, -4.058)
      washJug(k)
      wallLinen(k)
      block(0, -4.114, 1.44, 0.754)
    }
    if (!pair) {
      const cupboardZ = first ? -0.703 : -1.079
      cupboard(-s, cupboardZ)
      if (kind === 'class2' || (kind === 'class1' && number % 3 === 0))
        travelPiece(k, -s * (W - 0.293), 2.077, cupboardZ, number + deck)
      if (kind === 'class2') {
        k.box('1', -s * (W - 0.621), 1.24, cupboardZ, 0.044, 1.31, 0.716)
        k.glass(-s * (W - 0.65), 1.24, cupboardZ, 0.665, 1.25, s * half)
      }
      const x = -s * (W - 0.381)
      const shift = first ? 0.703 : 0.386
      if (feature.pair || (feature.sofa && made)) {
        k.box(wood, x, 0.312, -2.777 + shift, 0.677, 0.55, 1.77)
        k.box('32', x, 0.644, -2.777 + shift, 0.676, 0.162, 1.77)
        k.box('33', x, 0.74, -2.187 + shift, 0.691, 0.054, 0.591)
        k.box(cream, x, 0.739, -3.179 + shift, 0.658, 0.04, 0.212)
        for (const side of sides) {
          k.tube(brass, x + 0.315 * side, 0.575, -3.631 + shift, 0.022, 0.901)
          k.ball(brass, x + 0.315 * side, 1.053, -3.631 + shift, 0.041)
        }
        k.rod(brass, [x + 0.315, 0.956, -3.631 + shift], [x - 0.315, 0.956, -3.631 + shift], 0.019)
        cushionForBerth(k, x, 0.816, -3.379 + shift, 0.72)
        block(x, -2.777 + shift, 0.7, 1.806)
      } else {
        k.box(wood, x, 0.312, -2.77 + shift, 0.677, 0.55, first ? 1.771 : 1.482)
        k.box(first ? '34/2/2' : fabric, x, 0.61, -2.77 + shift, 0.676, 0.123, 1.52)
        k.box(first ? '34/3/1' : fabric, x - 0.256 * s, 0.819, -2.77 + shift, 0.147, 0.49, 1.51)
        sofaTrim(k, x, -2.77 + shift, s)
        if (first) {
          // The end rails fold flat under the prepared berth. Keep the
          // footprint invariant when the passenger remakes the bed.
          sofaArms(k, x, -2.777 + shift, wood)
          block(x, -2.777 + shift, 0.7, 1.806)
        } else block(x, -2.77 + shift, 0.7, 1.526)
      }
    }
  } else if (kind === 'office' || kind === 'suite' || kind === 'mess') {
    const plainMess = kind === 'mess' && roomLining(kind, c.title) !== undefined
    if (kind === 'office') bureau()
    else if (kind === 'suite') {
      const tea = new Craft()
      const z = -3.718
      table(tea, 0, 0, 0.437, 2, 'suite')
      k.merge(tea, 0, 0, z, half / 2)
      block(0, z, 0.887, 0.887)
      for (const s of sides) block(s * 0.833, z, 0.588, 0.82)
      palm(k, -W + 0.487, -0.466, 0.73)
      block(-W + 0.487, -0.466, 0.646, 0.649)
    } else {
      k.tube(wood, 0, 0.391, -3.719, 0.131, 0.764)
      k.tube(plainMess ? '20' : cream, 0, 0.788, -3.719, 0.64, 0.072, 1, 32)
      for (const s of sides) {
        chair(
          k,
          s * 0.942,
          -3.719,
          -s * half,
          c.title.includes('zweiten') ? 0x1f3a2c : plainMess ? '20' : fabric,
          true,
        )
        k.tube(cream, s * 0.36, 0.844, -3.719, 0.147, 0.034)
        k.tube(cream, s * 0.36, 0.915, -3.719, 0.076, 0.124)
        k.ring(cream, s * 0.449, 0.919, -3.719, 0.038, 0.01)
      }
      block(0, -3.719, 1.286, 1.286)
      for (const s of sides) block(s * 0.988, -3.719, 0.58, 0.822)
    }
    cupboard(-1, -1.28)
    if (kind === 'suite') {
      k.box(brass, -W + 0.621, 1.112, -1.28, 0.044, 1.563, 0.716)
      k.glass(-W + 0.65, 1.112, -1.28, 0.665, 1.508, half)
    }
    // Teak bench along the wall instead of the bookcase.
    if (plainMess) {
      const seat = c.title.includes('zweiten') ? 0x1f3a2c : '20'
      k.box('20', W - 0.24, 0.2, -1.55, 0.42, 0.4, 1.86)
      k.box(seat, W - 0.25, 0.43, -1.55, 0.46, 0.07, 1.86)
      k.box(seat, W - 0.05, 0.78, -1.55, 0.08, 0.6, 1.86)
    } else k.box('13', W - 0.2, 1.178, -1.55, 0.336, 2.31, 1.86)
    block(W - 0.2, -1.55, 0.4, 1.89)
  } else if (kind === 'wash') {
    washroom(c, k, block, running)
  } else if (kind === 'electric' || kind === 'work' || kind === 'casing') {
    workshop(c, k, block)
  } else holds(c, k, block)
}
