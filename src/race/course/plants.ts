import { ConeGeometry, DoubleSide, Group, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { fern, rock } from '../../world/plants'
import { dice } from '../../world/random'
import type { Course } from '../courses'
import { HALF } from '../stream'
import { bushes, logPile, logs } from './barriers'
import { FLORA } from './flora'
import { beyond, plant, type Part, type Planted } from './planting'
import { bush, giant, palm } from './trees'

/** Bushes and logs along the road, and trees, ferns and rocks further out. Each course has its own mix. */
export function buildPlants({ id, track, hazard }: Course, full: boolean): Group {
  const { trees, palms, ferns, rocks, mounds, ...rows } = FLORA[id]
  const [group, random] = [new Group(), dice(21)]
  const onLand = ({ x, z }: Planted) => !hazard || hazard.stream.away(x, z) > HALF + 1.4
  const add = (places: Planted[], part: Part) => plant(group, track, places.filter(onLand), part)
  const plain = (shape: BufferGeometry): Part => ({ shape, material: matte(full, '#ffffff', null, DoubleSide) })
  add(bushes(track, random, rows.bushes, full), plain(bush(random, full)))
  add(logs(track, random, rows.logs), plain(logPile()))
  add(beyond(track, random, full ? 95 : 50, 17, 27, trees), giant(random, full))
  add(beyond(track, random, full ? 130 : 45, 17, 30, { share: palms, color: trees.color }), palm(random, full))
  add(beyond(track, random, full ? 330 : 80, 11, 24, ferns), plain(mergeGeometries(fern(2.9, random, full))))
  add(beyond(track, random, 150, 11, 26, rocks), plain(rock(1.6, random)))
  add(beyond(track, random, 130, 13, 28, mounds), plain(mound()))
  return group
}

/** Three pointed shapes that lean against each other. */
const mound = (): BufferGeometry =>
  mergeGeometries([[0, 0, 5.4, 1.5], [1.1, 0.7, 3.4, 1.1], [-0.9, 0.9, 2.6, 1]].map(([x, z, tall, wide]) => new ConeGeometry(wide, tall, 6, 2).rotateZ(-x * 0.09).translate(x, tall * 0.45, z)))
