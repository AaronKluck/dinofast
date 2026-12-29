import type { Entrant } from './field'
import { hit, nearest, within, type Reach } from './hits'
import { begin, during, isDizzy, isReady, type Power } from './power'

/** How close someone may come from behind or beside before the tail swings, and how far it gets. */
const GUARD: Reach = { ahead: [-6, 2], aside: 3.6 }
const SWEEP: Reach = { ahead: [-6.8, 3], aside: 4.2 }
/** When the tail lands, and how long it keeps turning away others. */
const LANDS: [number, number] = [0.28, 0.42]
const SWING = 1
/** Two cars are beside each other, and not one behind the other, from this angle on. Straight behind is 0. */
const BESIDE = 0.44

/** The Stegosaurus whacks anyone who catches up with it, all by itself. The player's then races off, or this power would win far less often than the others. */
export const TAIL: Power = {
  recharge: 8,
  dash: [0, 0],
  boost: 1.4,
  rush: [LANDS[0], 3.3],
  automatic: true,
  tempting: () => false,
  act(self, others) {
    const comer = nearest(self, others.filter((e) => e.car.speed > self.car.speed), GUARD)
    if (comer && isReady(self)) swing(self, comer)
    if (!self.spent && during(LANDS, self.sincePower)) land(self)
  },
}

/** Swings the tail at someone. That cancels out if they are using their own power, or have a tail themselves and are not mostly behind. */
function swing(self: Entrant, comer: Entrant): void {
  turnTail(self, comer)
  if (isAttacking(comer) || (isBeside(self, comer) && raisesTail(comer, self))) cancel(self, comer)
}

function land(self: Entrant): void {
  if (!self.target || !within(self, self.target, SWEEP)) return
  hit(self.target)
  self.spent = true
}

function turnTail(self: Entrant, target: Entrant): void {
  begin(self)
  self.target = target
  self.towards = Math.atan2(target.car.side - self.car.side, self.car.distance - target.car.distance)
}

/** Whether this car has a tail that is ready, or already swinging, to turn away the other. */
export function raisesTail(self: Entrant, other: Entrant): boolean {
  if (!self.power.automatic || isDizzy(self)) return false
  if (isReady(self)) turnTail(self, other)
  return self.sincePower < SWING
}

function isBeside({ car: a }: Entrant, { car: b }: Entrant): boolean {
  return Math.atan2(Math.abs(a.side - b.side), Math.abs(a.distance - b.distance)) > BESIDE
}

/** From when a power is used until its dash is over. */
const isAttacking = ({ power, sincePower, spent }: Entrant) => !spent && sincePower < power.dash[1]

export function cancel(a: Entrant, b: Entrant): void {
  a.spent = b.spent = true
}
