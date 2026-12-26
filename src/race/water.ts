import { CatmullRomCurve3, Vector3 } from 'three'
import { during } from './power'
import type { Track } from './track'

/** From the middle of the river to its banks. */
export const HALF = 3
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
  /** The river goes through these [x, z] points. */
  river: [number, number][]
  /** Where the bridge is on the first ford of a lap, the second and so on. */
  bridges: number[]
  puddles: [distance: number, side: number, size: number][]
}

type Place = { distance: number; side: number }
type Span = [from: number, to: number]

/** A river that crosses a track, with a narrow bridge at each ford, and puddles on the road. */
export class Water {
  /** The middle of the river, about one unit apart. */
  readonly river: { x: number; z: number }[]
  readonly fords: Ford[]
  readonly puddles: Puddle[]

  constructor(
    private readonly track: Track,
    { river, bridges, puddles }: Plan,
  ) {
    const curve = new CatmullRomCurve3(river.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
    this.river = curve.getSpacedPoints(Math.round(curve.getLength()))
    this.fords = this.crossings().map((distance, i) => ({ distance, bridge: bridges[i] }))
    this.puddles = puddles.map(([distance, side, size]) => ({ distance, side, size }))
  }

  /** How far a point is from the middle of the river. */
  away(x: number, z: number): number {
    return Math.min(...this.river.map((spot) => Math.hypot(spot.x - x, spot.z - z)))
  }

  /** How deep a car is in the river: 0 on land or on a bridge, and 1 in the middle. */
  depth({ distance, side }: Place): number {
    const ford = this.fordNear(distance, HALF * 3)
    if (!ford || Math.abs(side - ford.bridge) < DRY) return 0
    const { x, z } = this.track.beside(distance, side)
    return Math.max(0, Math.min(1, HALF + 0.5 - this.away(x, z)))
  }

  inPuddle(car: Place): boolean {
    return this.puddles.some(({ distance, side, size }) => Math.abs(this.track.between(car.distance, distance)) < size + RIM && Math.abs(car.side - side) < size * 0.8 + RIM)
  }

  /** Whether the river runs over the road at about this distance. */
  fordNear(distance: number, reach: number): Ford | undefined {
    return this.fords.find((ford) => Math.abs(this.track.between(distance, ford.distance)) < reach)
  }

  /** The lane that stays dry, if there is water soon: over the bridge, or around a puddle. */
  dryLane(car: Place): number | undefined {
    const soon = (thing: { distance: number }, look: Span) => during(look, this.track.between(car.distance, thing.distance))
    const ford = this.fords.find((ford) => soon(ford, [-HALF * 2, LOOK]))
    const puddle = this.puddles.find((puddle) => soon(puddle, [-puddle.size, LOOK * 0.7]) && Math.abs(car.side - puddle.side) < puddle.size + 1.4)
    return ford?.bridge ?? (puddle && around(puddle, car.side))
  }

  /** Where the middle of the river meets the middle of the road. */
  private crossings(): number[] {
    const away = Array.from({ length: Math.floor(this.track.length) }, (_, distance) => {
      const { x, z } = this.track.at(distance)
      return this.away(x, z)
    })
    return away.flatMap((here, i) => (here < 1 && here <= away[i - 1] && here < away[i + 1] ? [i] : []))
  }
}

/** The lane past a puddle, on the side where the car is, unless that is too close to the grass. */
function around({ side, size }: Puddle, from: number): number {
  const past = (from > side ? 1 : -1) * (size * 0.8 + 1.6)
  return Math.abs(side + past) < 5 ? side + past : side - past
}
