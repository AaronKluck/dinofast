import { CatmullRomCurve3, Vector3 } from 'three'
import type { Entrant } from './field'
import type { Track } from './track'

/** From the middle of a stream to its banks. */
export const HALF = 3

/** The [x, z] points that a stream goes through, from where it is widest. */
export type Points = [number, number][]

/** Something on a track that drivers have to watch out for. */
export interface Hazard {
  readonly stream: Stream
  /** What it does to a car, wherever that is now. Called all the time. */
  touch(entrant: Entrant): void
  /** The lane that gets a car past what comes soon, if there is anything. */
  safeLane(car: { distance: number; side: number }): number | undefined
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
