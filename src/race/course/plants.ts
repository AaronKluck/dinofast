import { DoubleSide, Group } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { fern, rock } from '../../world/plants'
import { dice } from '../../world/random'
import { WALL, type Track } from '../track'
import { beyond, plant, type Part, type Planted } from './planting'
import { bush, giant, palm } from './trees'

/** Bushes along the road, and trees, ferns and rocks further out. */
export function buildPlants(track: Track, full: boolean): Group {
  const group = new Group()
  const random = dice(21)
  const add = (places: Planted[], part: Part) => plant(group, track, places, part)
  add(bushes(track, random), { shape: bush(random, full), material: matte(full, '#35802f') })
  add(beyond(track, random, full ? 95 : 50, 17, 27), giant(random, full))
  add(beyond(track, random, full ? 130 : 45, 17, 30), palm(random, full))
  const leaves = matte(full, '#2f7d3a', null, DoubleSide)
  add(beyond(track, random, full ? 330 : 80, 11, 24), { shape: mergeGeometries(fern(2.9, random, full)), material: leaves })
  add(beyond(track, random, 45, 11, 26), { shape: rock(1.6, random), material: matte(full, '#7d7a68') })
  return group
}

/** A thick row of bushes on both sides, which is what stops the cars. */
function bushes(track: Track, random: () => number): Planted[] {
  const count = Math.floor(track.length / 2.6)
  return [-1, 1].flatMap((side) =>
    Array.from({ length: count }, (_, i) => {
      const distance = (i / count) * track.length
      const { x, z } = track.beside(distance, (WALL + 1 + random() * 0.6) * side)
      return { distance, x, z, turn: random() * 6, size: 0.85 + random() * 0.45 }
    }),
  )
}
