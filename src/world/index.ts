/** Everything beyond the open deck. Loaded after the first picture is on screen. */
import type { Zone } from '../core/world.ts'
import { stair } from './stair.ts'
import { bridge } from './bridge.ts'
import { radio } from './radio.ts'
import { lounge } from './lounge.ts'
import { dining } from './dining.ts'
import { boiler } from './boiler.ts'
export const rooms: Zone[] = [stair, bridge, radio, lounge, dining, boiler]
