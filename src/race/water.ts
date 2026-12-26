import type { Entrant } from './field'
import { skid } from './hits'
import { during, isAloft } from './power'
import { HALF, Stream, type Hazard, type Points } from './stream'
import type { Track } from './track'

/** How far the middle of a car can be from the middle of a bridge, and still stay dry. */
const DRY = 1.7
/** How far ahead a driver looks for water. */
const LOOK = 26
/** Around the part of a puddle that you see, this still makes a car skid. */
const RIM = 0.5

/** Where the river runs over the road. The bridge is this far to the right of the middle. */
export interface Ford {
  distance: number
  bridge: number
}

export interface Puddle {
  distance: number
  side: number
  size: number
}

interface Plan {
  river: Points
  /** Where the bridge is on the first ford of a lap, the second and so on. */
  bridges: number[]
  puddles: [distance: number, side: number, size: number][]
}

type Place = { distance: number; side: number }
type Span = [from: number, to: number]

/** A river that crosses a track, with a narrow bridge at each ford, and puddles on the road. */
export class Water implements Hazard {
  readonly stream: Stream
  readonly fords: Ford[]
  readonly puddles: Puddle[]

  constructor(
    private readonly track: Track,
    { river, bridges, puddles }: Plan,
  ) {
    this.stream = new Stream(track, [river])
    this.fords = this.stream.crossings.map((distance, i) => ({ distance, bridge: bridges[i] }))
    this.puddles = puddles.map(([distance, side, size]) => ({ distance, side, size }))
  }

  /** The river slows cars down, and puddles make them skid. Flyers stay dry. */
  touch(entrant: Entrant): void {
    entrant.depth = isAloft(entrant) ? 0 : this.depth(entrant.car)
    if (this.inPuddle(entrant.car)) skid(entrant)
  }

  /** The lane that stays dry: over the bridge, or around a puddle. */
  safeLane(car: Place): number | undefined {
    const soon = (thing: { distance: number }, look: Span) => during(look, this.track.between(car.distance, thing.distance))
    const ford = this.fords.find((ford) => soon(ford, [-HALF * 2, LOOK]))
    const puddle = this.puddles.find((puddle) => soon(puddle, [-puddle.size, LOOK * 0.7]) && Math.abs(car.side - puddle.side) < puddle.size + 1.4)
    return ford?.bridge ?? (puddle && around(puddle, car.side))
  }

  room(x: number, z: number): number {
    return this.stream.room(x, z)
  }

  onRoad(distance: number): boolean {
    return this.stream.crosses(distance, HALF + 2)
  }

  /** How deep a car is in the river. It is dry on the bridges. */
  private depth(car: Place): number {
    const onBridge = this.fords.some(({ distance, bridge }) => Math.abs(this.track.between(car.distance, distance)) < HALF * 3 && Math.abs(car.side - bridge) < DRY)
    return onBridge ? 0 : this.stream.depth(car)
  }

  private inPuddle(car: Place): boolean {
    return this.puddles.some(({ distance, side, size }) => Math.abs(this.track.between(car.distance, distance)) < size + RIM && Math.abs(car.side - side) < size * 0.8 + RIM)
  }
}

/** The lane past a puddle, on the side where the car is, unless that is too close to the grass. */
function around({ side, size }: Puddle, from: number): number {
  const past = (from > side ? 1 : -1) * (size * 0.8 + 1.6)
  return Math.abs(side + past) < 5 ? side + past : side - past
}
