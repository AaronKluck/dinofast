import { RULES } from './driving'
import type { Entrant } from './field'
import { ROAD } from './track'

/** A dizzy car spins for this long, and cannot be hit again until it is `safe`. */
export const SPIN = { lasts: 1.1, safe: 3.5, speed: 0.35 }

/** In a puddle, a car slides for this long and can hardly steer. It cannot slip again until it is `safe`. */
export const SKID = { lasts: 0.8, safe: 2.5, speed: 0.72, grip: 0.15 }

/** In the middle of a river, cars get up to this part of their speed. */
const WADING = 0.62

/** A jump from a ramp takes this long, and gives a car some speed. */
export const JUMP = { lasts: 0.9, boost: 1.25 }

/** Lava makes a car hop for this long, and leaves it this part of its speed. It cannot burn again until it is `safe`. */
export const BURN = { lasts: 1, safe: 2.5, speed: 0.5 }

/** Seconds that a flyer stays safe after it comes down. */
const LANDING = 1

/** What a dino's power does in the race. Times are in seconds after it is used, and match its animation. */
export interface Power {
  /** Seconds until it can be used again. */
  recharge: number
  /** While it lasts, the car is this many times faster. */
  dash: [from: number, to: number]
  boost: number
  /** The player also gets the boost during this time, even after hitting someone or being turned away. Rivals do not. */
  rush?: [from: number, to: number]
  /** While it is high enough to pass over other cars, bumps and grass do not matter. */
  aloft?: [from: number, to: number]
  /** An automatic power uses itself, and turns away others that hit its owner. */
  automatic?: boolean
  /** This power cannot be used at all unless it is `tempting`. */
  needsPrey?: boolean
  /** Rivers do not slow it down, and it does not slip on puddles. */
  swims?: boolean
  /** Whether this is a good moment to press the button. */
  tempting(self: Entrant, others: Entrant[]): boolean
  /** Called all the time while the car drives, to aim and to strike others. */
  act(self: Entrant, others: Entrant[]): void
}

export const isDizzy = (entrant: Entrant): boolean => entrant.sinceSpin < SPIN.lasts
export const isSkidding = (entrant: Entrant): boolean => entrant.sinceSkid < SKID.lasts
export const isDashing = (entrant: Entrant): boolean => (!entrant.spent && during(entrant.power.dash, entrant.sincePower)) || isRushing(entrant)
const isRushing = ({ power, sincePower, rival }: Entrant): boolean => !rival && power.rush !== undefined && during(power.rush, sincePower)
export const isReady = (entrant: Entrant): boolean => entrant.sincePower >= entrant.power.recharge && !isDizzy(entrant)

export const isJumping = (entrant: Entrant): boolean => entrant.sinceJump < JUMP.lasts
/** Flying or jumping over everything on the road. */
export const isAloft = (entrant: Entrant): boolean => isJumping(entrant) || (entrant.power.aloft !== undefined && during(entrant.power.aloft, entrant.sincePower))
/** Nobody can reach a car that jumps. Someone who flies is safe from the moment they use their power until just after they land, often between other cars. */
export const isUntouchable = (entrant: Entrant): boolean => isJumping(entrant) || (entrant.power.aloft !== undefined && entrant.sincePower < entrant.power.aloft[1] + LANDING)

export function begin(self: Entrant): void {
  Object.assign(self, { sincePower: 0, target: undefined, puddle: undefined, spent: false })
}

/** Gets a dashing car up to speed much faster than its engine would. It does not help on the grass. */
export function dash(self: Entrant, dt: number): void {
  if (!isDashing(self) || (Math.abs(self.car.side) > ROAD && !isAloft(self))) return
  self.car.speed += Math.max(0, topSpeed(self) - self.car.speed) * Math.min(1, dt * 4)
}

/** The speed it is trying to reach on the road. */
export const topSpeed = (entrant: Entrant): number => RULES.topSpeed * topPace(entrant)

/** The same, as a part of the normal top speed. */
export function topPace(entrant: Entrant): number {
  if (isDizzy(entrant)) return SPIN.speed
  const wading = entrant.power.swims ? 1 : 1 - entrant.depth * (1 - WADING)
  return entrant.pace * entrant.hurry * wading * (isDashing(entrant) ? entrant.power.boost : 1) * (isJumping(entrant) ? JUMP.boost : 1)
}

export const during = ([from, to]: [number, number], time: number) => time >= from && time < to
