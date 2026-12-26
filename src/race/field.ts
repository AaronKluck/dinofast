import { drive, newCar, steerWell, type Car } from './driving'
import { begin, dash, isAloft, isDizzy, isReady, isSkidding, SKID, topPace, type Power } from './power'
import { CHOMP } from './powers'
import { planRival, type Rival } from './rival'
import type { Track } from './track'

export const LAPS = 3

/** How close two cars can get, measured between their middles, along and across the road. */
const LONG = 4.6
const WIDE = 2.4
/** Where the cars wait at the start. */
export const SLOTS: [behind: number, side: number][] = [[5, -2.8], [5, 2.8], [12, -2.8], [12, 2.8], [19, 0]]

export interface Entrant {
  car: Car
  /** Part of the top speed that it drives at. */
  pace: number
  power: Power
  /** Seconds since it used its power, and since it was hit. */
  sincePower: number
  sinceSpin: number
  /** Seconds since someone bounced off its head. */
  sinceBonk: number
  /** Seconds since it slipped on a puddle. */
  sinceSkid: number
  /** Where the puddle is that it left on the road. */
  puddle?: { distance: number; side: number }
  /** Who this use of the power is after, and whether it has done all it can. */
  target?: Entrant
  spent: boolean
  /** Where the tail swings: 0 is straight behind, and PI / 2 is to the right. */
  towards: number
  /** Its place at the finish, once it gets there. */
  finished?: number
  /** Who drives it, if not the player. */
  rival?: Rival
}

/** All the cars in a race, and the rules between them. The player is the last one, and starts at the back. */
export class Field {
  readonly entrants: Entrant[]

  /** One rival for each pace. The seed decides what the rivals do. `powers` is in the same order, with the player's last. */
  constructor(
    private readonly track: Track,
    paces: number[],
    seed = 1,
    powers: Power[] = [],
  ) {
    const rivals = paces.map((pace, i) => this.enter(i, pace, powers[i], planRival(seed * 100 + i)))
    this.entrants = [...rivals, this.enter(paces.length, 1, powers[paces.length])]
  }

  get player(): Entrant {
    return this.entrants[this.entrants.length - 1]
  }

  /** 1 for the first car. */
  place(entrant: Entrant): number {
    return entrant.finished ?? 1 + this.entrants.filter((e) => e !== entrant && (e.finished || e.car.distance > entrant.car.distance)).length
  }

  /** Whether its power has recharged, and would do something now. */
  canUse(entrant: Entrant): boolean {
    return isReady(entrant) && (!entrant.power.needsPrey || this.tempting(entrant))
  }

  /** Lets a car use its power, if it can and has a button. */
  usePower(entrant: Entrant): void {
    if (this.canUse(entrant) && !entrant.power.automatic) begin(entrant)
  }

  /** Whether using the power now is likely to hit someone. */
  tempting(entrant: Entrant): boolean {
    return entrant.power.tempting(entrant, this.others(entrant))
  }

  /** Moves everything by a short time. `steer` is the player's. */
  tick(steer: number, dt: number): void {
    for (const entrant of this.entrants) this.move(entrant, steer, dt)
    for (const entrant of this.entrants) this.act(entrant)
    this.keepApart()
    for (const entrant of this.entrants) {
      if (!entrant.finished && entrant.car.distance >= LAPS * this.track.length) entrant.finished = this.place(entrant)
    }
  }

  private enter(slot: number, pace: number, power: Power = CHOMP, rival?: Rival): Entrant {
    const [behind, side] = SLOTS[slot]
    return { car: newCar(-behind, side), pace, power, rival, sincePower: 99, sinceSpin: 99, sinceBonk: 99, sinceSkid: 99, spent: true, towards: 0 }
  }

  private move(entrant: Entrant, playerSteer: number, dt: number): void {
    entrant.sincePower += dt
    entrant.sinceSpin += dt
    entrant.sinceBonk += dt
    entrant.sinceSkid += dt
    const steer = this.steering(entrant, playerSteer, dt)
    if (!isDizzy(entrant)) dash(entrant, dt)
    drive(entrant.car, steer * grip(entrant), this.track, dt, topPace(entrant), isAloft(entrant))
  }

  private steering(entrant: Entrant, playerSteer: number, dt: number): number {
    if (entrant.rival) return entrant.rival.steer(entrant, this, this.track, dt)
    // After the finish, the player's dino keeps going around by itself.
    return entrant.finished ? steerWell(entrant.car, this.track) : playerSteer
  }

  private act(entrant: Entrant): void {
    if (!isDizzy(entrant)) entrant.power.act(entrant, this.others(entrant))
  }

  private others(entrant: Entrant): Entrant[] {
    return this.entrants.filter((e) => e !== entrant)
  }

  /** Cars in the air are above the others. Dizzy cars do not block the road, or hitting someone would mean running into them. */
  private keepApart(): void {
    const solid = this.entrants.filter((e) => !isDizzy(e) && !isAloft(e))
    solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => bump(a.car, b.car)))
  }
}

/** How much of the steering works. */
const grip = (entrant: Entrant): number => (isDizzy(entrant) ? 0 : isSkidding(entrant) ? SKID.grip : 1)

/** Cars that touch slide apart sideways. If one drives into the back of the other, it has to slow down. */
function bump(a: Car, b: Car): void {
  const long = LONG - Math.abs(a.distance - b.distance)
  const wide = WIDE - Math.abs(a.side - b.side)
  if (long <= 0 || wide <= 0) return
  const [left, right] = a.side < b.side ? [a, b] : [b, a]
  const [back, front] = a.distance < b.distance ? [a, b] : [b, a]
  slideApart(left, right, wide)
  if (long < wide) holdBack(back, front, long)
}

function slideApart(left: Car, right: Car, overlap: number): void {
  const push = Math.min(overlap, 0.1) / 2
  left.side -= push
  right.side += push
  // Neither can keep steering into the other.
  left.heading = Math.max(left.heading, 0.04)
  right.heading = Math.min(right.heading, -0.04)
}

function holdBack(back: Car, front: Car, overlap: number): void {
  back.speed = Math.min(back.speed, front.speed)
  back.distance -= Math.min(overlap, 0.05)
}
