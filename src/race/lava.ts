import type { Entrant } from './field'
import { scorch } from './hits'
import { RAMP } from './jump'
import { during, isAloft } from './power'
import { HALF, Stream, type Hazard, type Points } from './stream'
import type { Track } from './track'

/** From the high end of a ramp to the lava. */
const EDGE = 1
/** How far ahead a driver looks for a ramp. */
const LOOK = 34

export interface Ramp {
  /** Where its high end is. */
  lip: number
  side: number
}

/** Streams of lava that cross a track, with a ramp to jump over each of them. */
export class Lava implements Hazard {
  readonly stream: Stream
  readonly ramps: Ramp[]

  /** `sides` is where the ramps are, in the order of a lap. */
  constructor(
    private readonly track: Track,
    { flows, sides }: { flows: Points[]; sides: number[] },
  ) {
    this.stream = new Stream(track, flows)
    this.ramps = this.stream.crossings.map((distance, i) => ({ lip: distance - HALF - EDGE, side: sides[i] }))
  }

  /** Ramps throw cars into the air, and lava burns those that drive into it. */
  touch(entrant: Entrant): void {
    const wasClimbing = entrant.climb > 0
    const left = this.leftToClimb(entrant)
    entrant.climb = left > 0 ? 1 - left / RAMP.long : 0
    if (wasClimbing && left <= 0) entrant.sinceJump = 0
    if (this.stream.depth(entrant.car) > 0.5) scorch(entrant)
  }

  /** The lane of the next ramp. */
  safeLane(car: { distance: number }): number | undefined {
    return this.ramps.find(({ lip }) => during([0, LOOK], this.track.between(car.distance, lip)))?.side
  }

  room(x: number, z: number): number {
    return this.stream.room(x, z)
  }

  onRoad(distance: number): boolean {
    return this.stream.crosses(distance, HALF + 2)
  }

  /** How far it is to the end of the ramp that a car is on, just past 0 if it has left it, or NaN if there is none. */
  private leftToClimb(entrant: Entrant): number {
    const { distance, side } = entrant.car
    const ramp = this.ramps.find((ramp) => Math.abs(side - ramp.side) < RAMP.half && during([-2, RAMP.long], this.track.between(distance, ramp.lip)))
    return ramp && !isAloft(entrant) ? this.track.between(distance, ramp.lip) : NaN
  }
}
