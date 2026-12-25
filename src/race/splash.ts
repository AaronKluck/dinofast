import type { Entrant } from './field'
import { within, type Reach } from './hits'
import { during, isAloft, isDizzy, SKID, type Power } from './power'

/** When the water lands, how far that is from the middle of the car, and when the puddle has dried up. */
export const PUDDLE = { when: 0.95, x: -3.9, dries: 8 }
/** How close the middle of a car has to be to have a wheel in it. */
const WET = { long: 2.2, wide: 2 }
/** Close enough behind to be likely to drive through it. */
const TAILING: Reach = { ahead: [-16, -4], aside: 2 }

/** The Spinosaurus throws water out behind it. The puddle makes others skid, and the push gives it a little speed. */
export const SPLASH: Power = {
  recharge: 9,
  dash: [0.4, 2.2],
  boost: 1.25,
  tempting: (self, others) => others.some((other) => within(self, other, TAILING)),
  act(self, others) {
    if (!self.spent && !self.puddle && during([PUDDLE.when, PUDDLE.dries], self.sincePower)) spill(self)
    if (self.puddle && self.sincePower < PUDDLE.dries) others.filter((other) => isIn(self.puddle!, other)).forEach(skid)
  },
}

function spill(self: Entrant): void {
  self.puddle = { distance: self.car.distance + PUDDLE.x, side: self.car.side }
}

const isIn = ({ distance, side }: { distance: number; side: number }, { car }: Entrant) =>
  Math.abs(car.distance - distance) < WET.long && Math.abs(car.side - side) < WET.wide

/** Makes a car slide for a moment. That is much less bad than being hit, so whatever it was doing goes on. */
function skid(other: Entrant): void {
  if (isAloft(other) || isDizzy(other) || other.sinceSkid < SKID.safe) return
  other.sinceSkid = 0
  other.car.speed *= SKID.speed
}
