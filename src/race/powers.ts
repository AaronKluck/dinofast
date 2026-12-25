import type { Entrant } from './field'
import { begin, during, isDashing, isDizzy, isReady, SPIN, type Power } from './power'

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
    if (self.spent || self.sincePower >= SNAP[1]) return
    self.target ??= nearest(self, others, AIM)
    if (!self.target) return
    swerve(self, self.target)
    if (during(SNAP, self.sincePower) && within(self, self.target, BITE)) {
      strike(self, self.target)
      self.spent = true
    }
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
    for (const other of others) {
      if (isDashing(self) && canBeHit(other) && within(self, other, HORNS)) strike(self, other)
    }
  },
}

/** How close someone may come from behind or beside before the tail swings, and how far it gets. */
const GUARD: Reach = { ahead: [-6, 2], aside: 3.6 }
const SWEEP: Reach = { ahead: [-6.8, 3], aside: 4.2 }
/** When the tail lands, and how long it keeps turning away others. */
const LANDS: [number, number] = [0.28, 0.42]
const SWING = 1
/** Two cars are beside each other, and not one behind the other, from this angle on. Straight behind is 0. */
const BESIDE = 0.44

/** The Stegosaurus whacks anyone who catches up with it, all by itself. */
export const TAIL: Power = {
  recharge: 8,
  dash: [0, 0],
  boost: 1,
  automatic: true,
  tempting: () => false,
  act(self, others) {
    const comer = nearest(self, others.filter((e) => e.car.speed > self.car.speed), GUARD)
    if (comer && isReady(self)) swing(self, comer)
    if (!self.spent && during(LANDS, self.sincePower)) land(self)
  },
}

/** By the `id` of the racer. */
export const POWERS: Record<string, Power> = { trex: CHOMP, triceratops: CHARGE, stegosaurus: TAIL }

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value))
const canBeHit = (entrant: Entrant) => entrant.sinceSpin >= SPIN.safe

function within(self: Entrant, other: Entrant, { ahead, aside }: Reach): boolean {
  return during(ahead, other.car.distance - self.car.distance) && Math.abs(other.car.side - self.car.side) < aside
}

function nearest(self: Entrant, others: Entrant[], reach: Reach): Entrant | undefined {
  const gap = (e: Entrant) => Math.abs(e.car.distance - self.car.distance)
  return others.filter((e) => canBeHit(e) && within(self, e, reach)).sort((a, b) => gap(a) - gap(b))[0]
}

function swerve({ car }: Entrant, target: Entrant): void {
  const sideways = clamp((target.car.side - car.side) * 7, HOMING.speed)
  const turn = Math.asin(clamp(sideways / Math.max(car.speed, 1), 1))
  car.heading = -clamp(turn, HOMING.turn)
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
function raisesTail(self: Entrant, other: Entrant): boolean {
  if (!self.power.automatic || isDizzy(self)) return false
  if (isReady(self)) turnTail(self, other)
  return self.sincePower < SWING
}

function isBeside({ car: a }: Entrant, { car: b }: Entrant): boolean {
  return Math.atan2(Math.abs(a.side - b.side), Math.abs(a.distance - b.distance)) > BESIDE
}

/** From when a power is used until its dash is over. */
const isAttacking = ({ power, sincePower, spent }: Entrant) => !spent && sincePower < power.dash[1]

function cancel(a: Entrant, b: Entrant): void {
  a.spent = b.spent = true
}

/** Hits someone, unless their tail turns the attack away. */
function strike(self: Entrant, other: Entrant): void {
  if (raisesTail(other, self)) cancel(self, other)
  else hit(other)
}

function hit(other: Entrant): void {
  other.sinceSpin = 0
  other.car.speed *= SPIN.speed
  // Whatever it was doing is over.
  other.spent = true
}
