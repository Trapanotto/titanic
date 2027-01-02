/** Shared shapes of the ship's directory. */
import type { Room } from './manifest.ts'
export type Mark = { id: string; goal: Room; label: string; tier: number; x: number; z: number; precise?: boolean; near?: number }
export type Frame = { x: number; z: number; yaw: number }
export type Floor = { add(x: number, z: number, w: number, d: number): void; blocks: number[][]; region: number[] }
