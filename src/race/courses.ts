import { JUNGLE, Track } from './track'

export type Biome = 'jungle' | 'river' | 'meadow' | 'volcano'

/** A track with its own look. */
export interface Course {
  id: Biome
  name: string
  track: Track
}

/** In the order in which they are raced. All of them start with a straight, and fit between the painted trees far away. */
export const COURSES: Course[] = [
  { id: 'jungle', name: 'Jungle', track: JUNGLE },
  /** Long and winding. */
  {
    id: 'river',
    name: 'River',
    track: new Track([
      [0, 0], [50, 1], [92, -8], [114, -38], [98, -68], [62, -68], [34, -48], [0, -48], [-16, -74], [2, -100], [38, -102],
      [72, -118], [70, -146], [36, -158], [-8, -150], [-46, -132], [-60, -98], [-76, -66], [-92, -34], [-68, -5], [-34, 0],
    ]),
  },
  /** Fast, with wide bends. */
  {
    id: 'meadow',
    name: 'Meadow',
    track: new Track([
      [0, 0], [64, 0], [116, -20], [134, -66], [108, -110], [58, -118], [14, -96], [-32, -104], [-78, -130], [-120, -104], [-124, -54], [-88, -14], [-40, 0],
    ]),
  },
  /** The sharpest bends. */
  {
    id: 'volcano',
    name: 'Volcano',
    track: new Track([
      [0, 0], [42, 0], [78, -10], [92, -40], [108, -70], [112, -108], [82, -128], [52, -110], [40, -76], [12, -54],
      [-16, -70], [-24, -106], [-54, -128], [-90, -116], [-98, -80], [-87, -50], [-89, -24], [-68, -3], [-36, 0],
    ]),
  },
]
