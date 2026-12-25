import { RULES } from './driving'
import type { Entrant } from './field'
import { ROAD } from './track'

/** A dizzy car spins for this long, and cannot be hit again until it is `safe`. */
export const SPIN = { lasts: 1.1, safe: 3.5, speed: 0.35 }

/** Seconds that a flyer stays safe after it comes down. */
const LANDING = 1

/** What a dino's power does in the race. Times are in seconds after it is used, and match its animation. */
export interface Power {
  /** Seconds until it can be used again. */
  recharge: number
  /** While it lasts, the car is this many times faster. */
  dash: [from: number, to: number]
  boost: number
  /** While it is high enough to pass over other cars, bumps and grass do not matter. */
  aloft?: [from: number, to: number]
  /** An automatic power uses itself, and turns away others that hit its owner. */
  automatic?: boolean
  /** Whether this is a good moment to press the button. */
  tempting(self: Entrant, others: Entrant[]): boolean
  /** Called all the time while the car drives, to aim and to strike others. */
  act(self: Entrant, others: Entrant[]): void
}

export const isDizzy = (entrant: Entrant): boolean => entrant.sinceSpin < SPIN.lasts
export const isDashing = ({ power, sincePower, spent }: Entrant): boolean => !spent && during(power.dash, sincePower)
export const isReady = (entrant: Entrant): boolean => entrant.sincePower >= entrant.power.recharge && !isDizzy(entrant)

export const isAloft = ({ power, sincePower }: Entrant): boolean => power.aloft !== undefined && during(power.aloft, sincePower)
/** Someone who flies is safe from the moment they use their power until just after they land, often between other cars. */
export const isUntouchable = ({ power, sincePower }: Entrant): boolean => power.aloft !== undefined && sincePower < power.aloft[1] + LANDING

export function begin(self: Entrant): void {
  Object.assign(self, { sincePower: 0, target: undefined, spent: false })
}

/** Gets a dashing car up to speed much faster than its engine would. It does not help on the grass. */
export function dash(self: Entrant, dt: number): void {
  if (!isDashing(self) || (Math.abs(self.car.side) > ROAD && !isAloft(self))) return
  const top = RULES.topSpeed * self.pace * self.power.boost
  self.car.speed += Math.max(0, top - self.car.speed) * Math.min(1, dt * 4)
}

export const during = ([from, to]: [number, number], time: number) => time >= from && time < to
