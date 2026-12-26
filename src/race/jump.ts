import type { Entrant } from './field'
import { isJumping, JUMP } from './power'

/** How long and high a ramp is, and how far from its middle a car can still use it. */
export const RAMP = { long: 5.5, high: 1.2, half: 2.9 }

/** How fast a car goes up when it leaves a ramp. It falls just hard enough to land in time. */
const UP = 6.5
const FALL = (2 * (RAMP.high + UP * JUMP.lasts)) / JUMP.lasts ** 2
/** Units for each second along the road, to know how much a flying car tilts. */
const ALONG = 24

/** How high a car is on a ramp or in the air after one, and how much its nose points up. */
export function lift(entrant: Entrant): { height: number; tilt: number } {
  const { climb, sinceJump: t } = entrant
  if (isJumping(entrant)) return { height: RAMP.high + UP * t - (FALL * t ** 2) / 2, tilt: Math.atan((UP - FALL * t) / ALONG) }
  return { height: climb * RAMP.high, tilt: climb > 0 ? Math.atan(RAMP.high / RAMP.long) : 0 }
}
