import { CylinderGeometry, Mesh, MeshBasicMaterial } from 'three'
import type { Biome } from '../courses'
import { paintPicture } from './textures'
import { HIGH, WIDE, type Pen } from './views/brush'
import { paintJungle } from './views/jungle'
import { paintMeadow } from './views/meadow'
import { paintRiver } from './views/river'
import { paintVolcano } from './views/volcano'

/** How far away the picture stands, around this middle of the track. */
const AROUND = { radius: 250, x: 10, z: -60 }
/** The picture is this many units high, and goes around twice. */
const TALL = 98

const VIEWS: Record<Biome, (c: Pen) => void> = { jungle: paintJungle, river: paintRiver, meadow: paintMeadow, volcano: paintVolcano }

/** A painted view all around, of everything that is too far away to reach. */
export function buildBackdrop(biome: Biome, full: boolean): Mesh {
  const map = paintPicture(WIDE, HIGH, full ? 1 : 0.5, VIEWS[biome])
  map.repeat.set(2, 1)
  const wall = new CylinderGeometry(AROUND.radius, AROUND.radius, TALL, 48, 1, true).translate(AROUND.x, TALL / 2 - 3, AROUND.z)
  const mesh = new Mesh(wall, new MeshBasicMaterial({ map, transparent: true, side: 1, fog: false, depthWrite: false }))
  // Behind everything else that is see-through, such as dust.
  mesh.renderOrder = -1
  return mesh
}
