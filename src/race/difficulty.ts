import { memory } from './memory'

/** The player is always a bit faster than normal, so that rivals who are behind do not catch up easily. */
export const PLAYER_PACE = 1.03
/** How fast each rival is, compared with normal. A clean race wins, and a messy one does not. */
const PACES = [0.945, 0.925, 0.9, 0.87]
/** After every race that was not won, rivals get slower by this much, up to `most` times. */
const EASIER = { step: 0.025, most: 4 }

export const paces = (losses: number): number[] => PACES.map((p) => p - EASIER.step * Math.min(losses, EASIER.most))

/** Races in a row that were not won. */
export const losses = (): number => Number(memory.read('losses')) || 0

export const remember = (place: number): void => memory.write('losses', String(place === 1 ? 0 : losses() + 1))
