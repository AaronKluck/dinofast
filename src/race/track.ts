import { CatmullRomCurve3, Vector3 } from 'three'

/** From the middle of the road to its edge, and to the bushes, which are the softest wall there is. */
export const ROAD = 6
export const WALL = 8.4

/** A place on the middle of the road. `angle` is which way the road goes: 0 is along x, and more is further left. */
export interface Spot {
  x: number
  z: number
  angle: number
  /** How sharply the road turns here, in radians for each unit of length. Left is positive. */
  bend: number
}

/** A closed loop of road through some [x, z] points, measured by distance along its middle. */
export class Track {
  readonly length: number
  private readonly spots: Spot[]

  constructor(corners: [number, number][]) {
    const curve = new CatmullRomCurve3(corners.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal')
    curve.arcLengthDivisions = 2000
    this.length = curve.getLength()
    const count = Math.round(this.length)
    const angles = Array.from({ length: count }, (_, i) => {
      const t = curve.getTangentAt(i / count)
      return Math.atan2(-t.z, t.x)
    })
    this.spots = angles.map((angle, i) => {
      const { x, z } = curve.getPointAt(i / count)
      const bend = turnBetween(angles[(i + count - 2) % count], angles[(i + 2) % count]) / (4 * (this.length / count))
      return { x, z, angle, bend }
    })
  }

  /** The road at a distance from the start. Going past the end starts another lap. */
  at(distance: number): Spot {
    const { spots } = this
    const place = (wrap(distance, this.length) / this.length) * spots.length
    const [a, b] = [spots[Math.floor(place) % spots.length], spots[(Math.floor(place) + 1) % spots.length]]
    const t = place % 1
    const mix = (from: number, to: number) => from + (to - from) * t
    return { x: mix(a.x, b.x), z: mix(a.z, b.z), angle: a.angle + turnBetween(a.angle, b.angle) * t, bend: mix(a.bend, b.bend) }
  }

  /** A place beside the middle of the road. `side` is how far to the right. */
  beside(distance: number, side: number): { x: number; z: number; angle: number } {
    const { x, z, angle } = this.at(distance)
    return { x: x + Math.sin(angle) * side, z: z + Math.cos(angle) * side, angle }
  }

  /** How far it is from one distance to another, the short way around the lap. Negative is behind. */
  between(from: number, to: number): number {
    const { length } = this
    return wrap(to - from + length / 2, length) - length / 2
  }

  /** How far a point is from the middle of the road. */
  distanceTo(x: number, z: number): number {
    return this.nearest(x, z).away
  }

  /** The place on the middle of the road that is nearest to a point, and how far away that is. */
  nearest(x: number, z: number): { distance: number; away: number } {
    // Squares are much quicker to compare than distances, and this is used for thousands of points.
    let [nearest, square] = [0, Infinity]
    this.spots.forEach((s, i) => {
      const other = (s.x - x) ** 2 + (s.z - z) ** 2
      if (other < square) [nearest, square] = [i, other]
    })
    return { distance: (nearest / this.spots.length) * this.length, away: Math.sqrt(square) }
  }
}

export const wrap = (value: number, size: number): number => ((value % size) + size) % size

/** The short way around from one angle to another. */
export const turnBetween = (from: number, to: number): number => wrap(to - from + Math.PI, Math.PI * 2) - Math.PI

/** Two long straights, a hairpin, an S and some wide bends. */
export const JUNGLE = new Track([
  [0, 0], [60, 0], [105, -8], [128, -42], [108, -78], [66, -82], [44, -58], [14, -48],
  [-14, -72], [-24, -108], [-62, -124], [-98, -104], [-106, -66], [-94, -28], [-64, -4], [-32, 1],
])
