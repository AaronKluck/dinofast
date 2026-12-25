import type { Entrant } from './field'
import { hit, nearest, within, type Reach } from './hits'
import { during, isDashing, type Power } from './power'
import { cancel, raisesTail, TAIL } from './tail'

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
      if (isDashing(self) && within(self, other, HORNS)) strike(self, other)
    }
  },
}

/** The Pteranodon flies over everyone. It hits nobody, and nobody can hit it. */
export const GLIDE: Power = {
  recharge: 9,
  dash: [0.42, 3.5],
  boost: 1.12,
  aloft: [0.8, 3.5],
  tempting: (self, others) => nearest(self, others, IN_LINE) !== undefined,
  act: () => {},
}

/** By the `id` of the racer. */
export const POWERS: Record<string, Power> = { trex: CHOMP, triceratops: CHARGE, stegosaurus: TAIL, pteranodon: GLIDE }

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value))

function swerve({ car }: Entrant, target: Entrant): void {
  const sideways = clamp((target.car.side - car.side) * 7, HOMING.speed)
  const turn = Math.asin(clamp(sideways / Math.max(car.speed, 1), 1))
  car.heading = -clamp(turn, HOMING.turn)
}

/** Hits someone, unless their tail turns the attack away. */
function strike(self: Entrant, other: Entrant): void {
  if (raisesTail(other, self)) cancel(self, other)
  else hit(other)
}
