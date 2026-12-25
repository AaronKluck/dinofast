import { RULES } from './driving'
import type { Entrant } from './field'
import { ROAD } from './track'

/** A dizzy car spins for this long, and cannot be hit again until it is `safe`. */
export const SPIN = { lasts: 1.1, safe: 3.5, speed: 0.35 }

/** What a dino's power does in the race. Times are in seconds after it is used, and match its animation. */
export interface Power {
  /** Seconds until it can be used again. */
  recharge: number
  /** While it lasts, the car is this many times faster. */
  dash: [from: number, to: number]
  boost: number
  /** Whether this is a good moment to use it. */
  tempting(self: Entrant, others: Entrant[]): boolean
  /** Called all the time while the car drives, to aim and to hit others. */
  act(self: Entrant, others: Entrant[]): void
}

/** Where a car can be reached, measured between the middles of the cars. */
interface Reach {
  ahead: [from: number, to: number]
  aside: number
}

const AIM: Reach = { ahead: [0, 9.5], aside: 4.6 }
const BITE: Reach = { ahead: [0, 8], aside: 2.5 }
const SNAP: [number, number] = [0.48, 0.66]
/** How fast the T. rex swerves towards the car it is after, and how far it turns for that at most. */
const HOMING = { speed: 9, turn: 0.45 }

/** The T. rex picks the nearest car ahead, swerves towards it and bites. It is easy to hit with, but catches only one. */
export const CHOMP: Power = {
  recharge: 6,
  dash: [0.15, 0.75],
  boost: 1.3,
  tempting: (self, others) => nearest(self, others, AIM) !== undefined,
  act(self, others) {
    if (self.hits > 0 || self.sincePower >= SNAP[1]) return
    self.target ??= nearest(self, others, AIM)
    if (!self.target) return
    swerve(self, self.target)
    if (during(SNAP, self.sincePower) && within(self, self.target, BITE)) hit(self, self.target)
  },
}

const HORNS: Reach = { ahead: [-1, 5.4], aside: 2.6 }
/** Roughly in line, and close enough to catch up with. */
const IN_LINE: Reach = { ahead: [0, 14], aside: 1.8 }

/** The Triceratops runs straight on, much faster and for longer, and hits everyone it touches. The driver has to aim. */
export const CHARGE: Power = {
  recharge: 8,
  dash: [0.5, 2.1],
  boost: 1.4,
  tempting: (self, others) => nearest(self, others, IN_LINE) !== undefined,
  act(self, others) {
    if (!during(this.dash, self.sincePower)) return
    for (const other of others) if (canBeHit(other) && within(self, other, HORNS)) hit(self, other)
  },
}

/** By the `id` of the racer. */
export const POWERS: Record<string, Power> = { trex: CHOMP, triceratops: CHARGE }

export const isDizzy = (entrant: Entrant): boolean => entrant.sinceSpin < SPIN.lasts
export const isDashing = ({ power, sincePower }: Entrant): boolean => during(power.dash, sincePower)

/** Gets a dashing car up to speed much faster than its engine would. It does not help on the grass. */
export function dash(self: Entrant, dt: number): void {
  if (!isDashing(self) || Math.abs(self.car.side) > ROAD) return
  const top = RULES.topSpeed * self.pace * self.power.boost
  self.car.speed += Math.max(0, top - self.car.speed) * Math.min(1, dt * 4)
}

const during = ([from, to]: [number, number], time: number) => time >= from && time < to
const canBeHit = (entrant: Entrant) => entrant.sinceSpin >= SPIN.safe

function within(self: Entrant, other: Entrant, { ahead, aside }: Reach): boolean {
  return during(ahead, other.car.distance - self.car.distance) && Math.abs(other.car.side - self.car.side) < aside
}

function nearest(self: Entrant, others: Entrant[], reach: Reach): Entrant | undefined {
  return others.filter((e) => canBeHit(e) && within(self, e, reach)).sort((a, b) => a.car.distance - b.car.distance)[0]
}

function swerve({ car }: Entrant, target: Entrant): void {
  const sideways = Math.max(-HOMING.speed, Math.min(HOMING.speed, (target.car.side - car.side) * 7))
  const turn = Math.asin(Math.max(-1, Math.min(1, sideways / Math.max(car.speed, 1))))
  car.heading = -Math.max(-HOMING.turn, Math.min(HOMING.turn, turn))
}

function hit(self: Entrant, other: Entrant): void {
  self.hits++
  other.sinceSpin = 0
  other.car.speed *= SPIN.speed
}
