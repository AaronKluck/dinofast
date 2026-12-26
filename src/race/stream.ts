import { CatmullRomCurve3, Vector3 } from 'three'
import type { Entrant } from './field'
import type { Track } from './track'

/** From the middle of a stream to its banks. */
export const HALF = 3

/** The [x, z] points that a stream goes through, from where it is widest. */
export type Points = [number, number][]

/** Something on a track that drivers have to watch out for. */
export interface Hazard {
  /** What it does to a car, wherever that is now. Called all the time. `time` is in seconds since the start. */
  touch(entrant: Entrant, time: number): void
  /** The lane that gets a car past what comes soon, if there is anything. */
  safeLane(car: { distance: number; side: number }): number | undefined
  /** How far a place is from it. Below 0, it takes up that place, so nothing can grow there. */
  room(x: number, z: number): number
  /** Whether it is on the road at this distance, where curbs would be in its way. */
  onRoad(distance: number): boolean
  /** How far it makes the ground jump up under a car, if it can do that. */
  jolt?(car: { distance: number }, time: number): number
}

/** Water or lava that runs over the road in one place or more. */
export class Stream {
  /** The middle of each part of it, about one unit apart. */
  readonly paths: { x: number; z: number }[][]
  /** The distances where it runs over the road, from the start of the lap. */
  readonly crossings: number[]

  constructor(
    private readonly track: Track,
    parts: Points[],
  ) {
    this.paths = parts.map((points) => {
      const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
      return curve.getSpacedPoints(Math.round(curve.getLength()))
    })
    this.crossings = this.findCrossings()
  }

  /** How far a point is from the middle of the stream. */
  away(x: number, z: number): number {
    return Math.min(...this.paths.flat().map((spot) => Math.hypot(spot.x - x, spot.z - z)))
  }

  /** How far a point is from its banks. Below 0 is in the stream. */
  room(x: number, z: number): number {
    return this.away(x, z) - HALF
  }

  /** Whether it runs over the road at about this distance. */
  crosses(distance: number, reach: number): boolean {
    return this.crossings.some((crossing) => Math.abs(this.track.between(distance, crossing)) < reach)
  }

  /** How deep it is at a place on the road: 0 on land, and 1 in the middle. */
  depth({ distance, side }: { distance: number; side: number }): number {
    if (!this.crosses(distance, HALF * 3)) return 0
    const { x, z } = this.track.beside(distance, side)
    return Math.max(0, Math.min(1, HALF + 0.5 - this.away(x, z)))
  }

  /** Where its middle meets the middle of the road. */
  private findCrossings(): number[] {
    const away = Array.from({ length: Math.floor(this.track.length) }, (_, distance) => {
      const { x, z } = this.track.at(distance)
      return this.away(x, z)
    })
    return away.flatMap((here, i) => (here < 1 && here <= away[i - 1] && here < away[i + 1] ? [i] : []))
  }
}
