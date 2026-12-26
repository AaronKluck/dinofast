import type { Car } from './driving'
import type { Entrant } from './field'
import { BURN, during, isAloft, isDizzy, isUntouchable, SKID, SPIN } from './power'

/** Where a car can be reached, measured between the middles of the cars. */
export interface Reach {
  ahead: [from: number, to: number]
  aside: number
}

/** How fast a car can swerve towards one that it is after, and how far any power can turn a car. */
const HOMING = 9
const SHARPEST = 0.45

const canBeHit = (entrant: Entrant) => entrant.sinceSpin >= SPIN.safe && !isUntouchable(entrant)

export function within(self: Entrant, other: Entrant, { ahead, aside }: Reach): boolean {
  return during(ahead, other.car.distance - self.car.distance) && Math.abs(other.car.side - self.car.side) < aside
}

/** The nearest car within reach, out of those that can be hit. */
export function nearest(self: Entrant, others: Entrant[], reach: Reach): Entrant | undefined {
  const gap = (e: Entrant) => Math.abs(e.car.distance - self.car.distance)
  return others.filter((e) => canBeHit(e) && within(self, e, reach)).sort((a, b) => gap(a) - gap(b))[0]
}

/** Spins someone out, unless they are safe for the moment. */
export function hit(other: Entrant): void {
  if (!canBeHit(other)) return
  other.sinceSpin = 0
  other.car.speed *= SPIN.speed
  // Whatever it was doing is over.
  other.spent = true
}

/** Makes a car slide for a moment. That is much less bad than being hit, so whatever it was doing goes on. */
export function skid(other: Entrant): void {
  if (other.power.swims || isAloft(other) || isDizzy(other) || other.sinceSkid < SKID.safe) return
  other.sinceSkid = 0
  other.car.speed *= SKID.speed
}

/** Burns the wheels of a car, which is slow for a moment and hops. */
export function scorch(other: Entrant): void {
  if (isAloft(other) || isDizzy(other) || other.sinceBurn < BURN.safe) return
  other.sinceBurn = 0
  other.car.speed *= BURN.speed
}

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value))

/** Points a car at another one, to get into its lane. */
export function swerve({ car }: Entrant, target: Entrant): void {
  slide(car, clamp((target.car.side - car.side) * 7, HOMING))
}

/** Turns a car so that it moves to the right at this speed, or as near to it as it can. */
export function slide(car: Car, sideways: number): void {
  const turn = Math.asin(clamp(sideways / Math.max(car.speed, 1), 1))
  car.heading = -clamp(turn, SHARPEST)
}
