import { Giants } from './giants'
import { Lava } from './lava'
import { JUNGLE, Track } from './track'
import { Water } from './water'

export type Biome = 'jungle' | 'river' | 'meadow' | 'volcano'

/** A track with its own look. */
export interface Course {
  id: Biome
  name: string
  track: Track
  hazard?: Water | Lava | Giants
}

const WINDING = new Track([
  [0, 0], [50, 1], [92, -8], [114, -38], [98, -68], [62, -68], [34, -48], [0, -48], [-16, -74], [2, -100], [38, -102],
  [72, -118], [70, -146], [36, -158], [-8, -150], [-46, -132], [-60, -98], [-76, -66], [-92, -34], [-68, -5], [-34, 0],
])

/** The river comes from a pond inside the first loop, and crosses the road three times. */
const RIVER = new Water(WINDING, {
  river: [[46, -24], [28, -25], [19, -45], [25, -73], [28, -101], [21, -129], [31, -158], [25, -188], [38, -225], [36, -262]],
  bridges: [-2.6, 2.6, -2.2],
  puddles: [[98, 2.6, 1.9], [205, 1.8, 2], [305, -1.6, 1.7], [330, 2.8, 1.5], [445, 1.6, 1.6], [566, 0, 2.1], [606, -3, 1.6], [634, 2.4, 1.9], [690, -1.4, 1.7]],
})

const CRATERS = new Track([
  [0, 0], [42, 0], [78, -10], [92, -40], [108, -70], [112, -108], [82, -128], [52, -110], [40, -76], [12, -54],
  [-16, -70], [-24, -106], [-54, -128], [-90, -116], [-98, -80], [-87, -50], [-89, -24], [-68, -3], [-36, 0],
])

/** Each stream comes from far away, and ends in a pool inside a bend. */
const LAVA = new Lava(CRATERS, {
  flows: [
    [[62, -66], [80, -67], [101, -56], [124, -43], [165, -40], [215, -60]],
    [[-60, -84], [-76, -88], [-98, -90], [-122, -88], [-165, -100], [-215, -95]],
  ],
  sides: [-1.9, 1.9],
})

const PLAINS = new Track([
  [0, 0], [64, 0], [116, -20], [134, -66], [108, -110], [58, -118], [14, -96], [-32, -104], [-78, -130], [-120, -104], [-124, -54], [-88, -14], [-40, 0],
])

const GIANTS = new Giants(PLAINS, [{ distance: 208, right: 1, first: 1.4 }, { distance: 575, right: -1, first: 3 }])

/** In the order in which they are raced. All of them start with a straight, and fit between the painted trees far away. */
export const COURSES: Course[] = [
  { id: 'jungle', name: 'Jungle', track: JUNGLE },
  /** Long and winding, with water. */
  { id: 'river', name: 'River', track: WINDING, hazard: RIVER },
  /** Fast, with wide bends, and giants to watch out for. */
  { id: 'meadow', name: 'Meadow', track: PLAINS, hazard: GIANTS },
  /** The sharpest bends, with lava to jump over. */
  { id: 'volcano', name: 'Volcano', track: CRATERS, hazard: LAVA },
]
