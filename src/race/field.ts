import { bump } from './bump'
import { catchUp } from './catchUp'
import { PLAYER_PACE } from './difficulty'
import { drive, newCar, steerWell, type Car } from './driving'
import { begin, dash, isAloft, isDizzy, isReady, isSkidding, SKID, topPace, type Power } from './power'
import { CHOMP } from './powers'
import { planRival, type Rival } from './rival'
import type { Hazard } from './stream'
import type { Track } from './track'

export const LAPS = 3
/** Seconds from the first light to green. */
export const COUNTDOWN = 3

/** Where the cars wait at the start. */
export const SLOTS: [behind: number, side: number][] = [[5, -2.8], [5, 2.8], [12, -2.8], [12, 2.8], [19, 0]]

/** Everything about an entrant that counts seconds since something happened. */
const TIMERS = ['sincePower', 'sinceSpin', 'sinceBonk', 'sinceSkid', 'sinceJump', 'sinceBurn'] as const

export interface Entrant {
  car: Car
  /** Part of the top speed that it drives at. */
  pace: number
  /** How many times faster it goes, to catch up with the leader. */
  hurry: number
  power: Power
  /** Seconds since it used its power, and since it was hit. */
  sincePower: number
  sinceSpin: number
  /** Seconds since someone bounced off its head. */
  sinceBonk: number
  /** Seconds since it slipped on a puddle. */
  sinceSkid: number
  /** How deep it is in a river, from 0 to 1. */
  depth: number
  /** How far up a ramp it is, from 0 to 1, and seconds since it jumped off one. */
  climb: number
  sinceJump: number
  /** Seconds since it drove into lava. */
  sinceBurn: number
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
  /** Seconds since the start. */
  time = 0

  /** One rival for each pace. The seed decides what the rivals do. `powers` is in the same order, with the player's last. */
  constructor(
    readonly track: Track,
    paces: number[],
    seed = 1,
    powers: Power[] = [],
    readonly hazard?: Hazard,
  ) {
    const rivals = paces.map((pace, i) => this.enter(i, pace, powers[i], planRival(seed * 100 + i)))
    this.entrants = [...rivals, this.enter(paces.length, PLAYER_PACE, powers[paces.length])]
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
    this.time += dt
    this.hurry()
    for (const entrant of this.entrants) this.move(entrant, steer, dt)
    for (const entrant of this.entrants) this.act(entrant)
    this.keepApart()
    this.finish()
  }

  private enter(slot: number, pace: number, power: Power = CHOMP, rival?: Rival): Entrant {
    const [behind, side] = SLOTS[slot]
    return { car: newCar(-behind, side), pace, hurry: 1, power, rival, sincePower: 99, sinceSpin: 99, sinceBonk: 99, sinceSkid: 99, sinceJump: 99, sinceBurn: 99, depth: 0, climb: 0, spent: true, towards: 0 }
  }

  /** Everyone behind the leader goes faster. */
  private hurry(): void {
    const lead = Math.max(...this.entrants.map(({ car }) => car.distance))
    for (const entrant of this.entrants) entrant.hurry = catchUp(lead - entrant.car.distance)
  }

  private move(entrant: Entrant, playerSteer: number, dt: number): void {
    for (const timer of TIMERS) entrant[timer] += dt
    const steer = this.steering(entrant, playerSteer, dt)
    if (!isDizzy(entrant)) dash(entrant, dt)
    drive(entrant.car, steer * grip(entrant), this.track, dt, topPace(entrant), isAloft(entrant))
    this.hazard?.touch(entrant, this.time)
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

  /** Two cars can arrive at the same moment. Then the one that got further is first. */
  private finish(): void {
    const arriving = this.entrants.filter((e) => !e.finished && e.car.distance >= LAPS * this.track.length)
    for (const entrant of arriving.sort((a, b) => b.car.distance - a.car.distance)) entrant.finished = this.place(entrant)
  }
}

/** How much of the steering works. */
const grip = (entrant: Entrant): number => (isDizzy(entrant) ? 0 : isSkidding(entrant) ? SKID.grip : 1)
