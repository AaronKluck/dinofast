import type { Entrant } from './field'
import { slide, within, type Reach } from './hits'
import { during, isAloft, type Power } from './power'

const PREY: Reach = { ahead: [1, 9.5], aside: 4.5 }
/** When he stands on the head of his prey, and when he is back on the ground. These match his animation. */
export const ON_HEAD: [from: number, to: number] = [0.78, 0.92]
const LANDS = 1.6
/** Where the middle of his car is then, measured from the middle of the other one: with his spring on its head, and well in front. */
const OVER_HEAD = 0.88
const IN_FRONT = 8
/** The hops cannot be faster than this, even if the prey is quick. */
const FASTEST = 48

/** The Velociraptor bounces off the head of the racer ahead, who only ducks, and gets the biggest boost. Without a head, there is no bounce. */
export const POUNCE: Power = {
  recharge: 9,
  dash: [0.34, 2.7],
  boost: 1.42,
  aloft: [0.45, 1.48],
  needsPrey: true,
  tempting: (self, others) => prey(self, others) !== undefined,
  act(self, others) {
    if (self.spent || self.sincePower >= LANDS) return
    self.target ??= prey(self, others)
    if (self.target && self.sincePower >= POUNCE.dash[0]) hop(self, self.target)
  },
}

/** The nearest car ahead. Someone who is flying is out of reach. */
function prey(self: Entrant, others: Entrant[]): Entrant | undefined {
  return others.filter((e) => !isAloft(e) && within(self, e, PREY)).sort((a, b) => a.car.distance - b.car.distance)[0]
}

/** First onto the head, then along with it for a moment, and then off to a place in front. */
function hop(self: Entrant, target: Entrant): void {
  // Aims a little early, to have stopped sliding by the time he lands on it.
  if (self.sincePower < ON_HEAD[1]) moveTo(self, target, OVER_HEAD, ON_HEAD[0] - 0.04)
  else moveTo(self, target, IN_FRONT, LANDS)
  if (during(ON_HEAD, self.sincePower) && target.sinceBonk > 0.5) target.sinceBonk = 0
}

/** Goes at the speed that gets him this far ahead of the target's middle, in its lane, at a moment of the power. */
function moveTo({ car, sincePower }: Entrant, target: Entrant, ahead: number, moment: number): void {
  const left = Math.max(moment - sincePower, 0.05)
  const needed = target.car.speed + (target.car.distance + ahead - car.distance) / left
  car.speed = Math.max(0, Math.min(FASTEST, needed))
  slide(car, (target.car.side - car.side) / left)
}
