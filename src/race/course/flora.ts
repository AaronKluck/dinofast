import { Color } from 'three'
import type { Biome } from '../courses'

/** What grows beside a track. The shares are of the places where there could be one. The colors of `trees` and `walls` are multiplied with their own. */
interface Flora {
  trees: { share: number; color: Color }
  palms: number
  ferns: { share: number; color: Color }
  rocks: { share: number; color: Color }
  /** Pointed rocks, or mounds built by termites. */
  mounds: { share: number; color: Color }
  /** The row along the road. Near the volcano, these are boulders. */
  bushes: Color
  logs: Color
  /** The painted rows of trees behind everything else. */
  walls: { share: number; color: Color }
}

const times = (r: number, g: number, b: number) => new Color(r, g, b)
const none = { share: 0, color: new Color() }

export const FLORA: Record<Biome, Flora> = {
  jungle: {
    trees: { share: 1, color: times(1, 1, 1) },
    palms: 1,
    ferns: { share: 1, color: new Color('#2f7d3a') },
    rocks: { share: 0.3, color: new Color('#7d7a68') },
    mounds: none,
    bushes: new Color('#35802f'),
    logs: new Color('#7a5434'),
    walls: { share: 1, color: times(1, 1, 1) },
  },
  river: {
    trees: { share: 0.5, color: times(0.8, 1, 1.25) },
    palms: 0.75,
    ferns: { share: 1, color: new Color('#3d9a5c') },
    rocks: { share: 0.7, color: new Color('#8d9a98') },
    mounds: none,
    bushes: new Color('#2c7d58'),
    logs: new Color('#8f8270'),
    walls: { share: 0.9, color: times(0.8, 1, 1.2) },
  },
  meadow: {
    trees: { share: 0.3, color: times(2.3, 1.15, 0.8) },
    palms: 0.15,
    ferns: { share: 0.5, color: new Color('#c4a23c') },
    rocks: { share: 0.35, color: new Color('#b98f5c') },
    mounds: { share: 0.4, color: new Color('#b9793f') },
    bushes: new Color('#97883a'),
    logs: new Color('#c9a878'),
    walls: { share: 0.3, color: times(2.6, 1.1, 0.6) },
  },
  volcano: {
    trees: { share: 0.12, color: times(1.3, 0.24, 0.6) },
    palms: 0,
    ferns: none,
    rocks: { share: 1, color: new Color('#4a4046') },
    mounds: { share: 1, color: new Color('#3b3238') },
    bushes: new Color('#453b40'),
    logs: new Color('#241c1e'),
    walls: { share: 0.5, color: times(2.2, 0.36, 0.9) },
  },
}
