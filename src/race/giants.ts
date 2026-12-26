import type { Entrant } from './field'
import { hit } from './hits'
import { during } from './power'
import type { Hazard } from './stream'
import { wrap, type Track } from './track'

/** Seconds between two slaps of a tail, and when it does what: it lands at 0, lies there, goes up, waits, winds up and falls. */
export const SLAP = { every: 4.2, lies: 0.8, up: 1.8, windsUp: 3, falls: 3.88 }
/** Where the tip of a tail lands, from the middle of the road towards the giant. The rest of the road is safe. */
export const TIP = -0.6
/** From the middle of a tail to the middle of a car that it can hit, along the road and beyond the tip. */
const TOUCH = { along: 2.1, beyond: 0.8 }
/** Where drivers stay clear of a tail, on the other side. */
const CLEAR = -3.8
/** How far away a slap can be felt. */
const FELT = 45
/** How far ahead a driver looks for a tail. */
const LOOK = 34
/** Where a giant stands, measured from the middle of the road, and half its width. In front of that is only its tail. */
export const STANDS = { from: 15, to: 47, wide: 6.5 }

/** A sauropod that stands beside the road, with its back to it. */
export interface Giant {
  distance: number
  /** 1 if it stands on the right, and -1 on the left. */
  right: 1 | -1
  /** Its first slap is this many seconds after the start. */
  first: number
}

/** Seconds since its tail landed on the road. Before the first time, it is as if it did that before the race. */
export const sinceSlap = ({ first }: Giant, time: number): number => wrap(time - first, SLAP.every)

/** Giants that slap their tails onto the road again and again. */
export class Giants implements Hazard {
  constructor(
    private readonly track: Track,
    readonly all: Giant[],
  ) {}

  /** Tails knock over everyone that they fall on, and everyone who drives into them. */
  touch(entrant: Entrant, time: number): void {
    if (this.all.some((giant) => sinceSlap(giant, time) < SLAP.lies && this.reaches(giant, entrant.car))) hit(entrant)
  }

  safeLane(car: { distance: number }): number | undefined {
    const next = this.all.find(({ distance }) => during([-TOUCH.along, LOOK], this.track.between(car.distance, distance)))
    return next && next.right * CLEAR
  }

  room(x: number, z: number): number {
    return Math.min(...this.all.map((giant) => {
      const { x: roadX, z: roadZ, angle } = this.track.at(giant.distance)
      const [dx, dz] = [x - roadX, z - roadZ]
      const out = giant.right * (dx * Math.sin(angle) + dz * Math.cos(angle))
      const aside = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle))
      return Math.max(aside - (out < STANDS.from ? 1 : STANDS.wide), -out, out - STANDS.to)
    }))
  }

  onRoad(distance: number): boolean {
    return this.all.some((giant) => Math.abs(this.track.between(distance, giant.distance)) < 2)
  }

  /** How far the ground jumps up and down near a tail that has just landed. */
  jolt({ distance }: { distance: number }, time: number): number {
    return Math.max(...this.all.map((giant) => {
      const [since, away] = [sinceSlap(giant, time), Math.abs(this.track.between(distance, giant.distance))]
      return 0.9 * Math.exp(-since * 7) * Math.sin(since * 38) * Math.max(0, 1 - away / FELT)
    }))
  }

  /** Whether a car is where the tail lands. */
  private reaches({ distance, right }: Giant, car: Entrant['car']): boolean {
    return Math.abs(this.track.between(car.distance, distance)) < TOUCH.along && car.side * right > TIP - TOUCH.beyond
  }
}
