import type { Entrant } from './field'
import { during, isUntouchable, SPIN } from './power'

/** Where a car can be reached, measured between the middles of the cars. */
export interface Reach {
  ahead: [from: number, to: number]
  aside: number
}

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
