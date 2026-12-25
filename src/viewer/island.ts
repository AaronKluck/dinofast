import { BoxGeometry, CircleGeometry, DoubleSide, Group, LatheGeometry, Vector2, type BufferGeometry, type Material } from 'three'
import { join } from '../racers/parts/shapes'
import { matte } from '../world/light'
import { fern, rock, tuft } from '../world/plants'
import { dice } from '../world/random'
import { groundTexture, TRACK } from './ground'

const RADIUS = 2.6
/** Each at [x, z], then its size. */
const FERNS = [[-1.2, -1.98, 1.05], [0.95, -2.08, 0.85], [-0.15, -2.25, 0.7], [1.35, 1.92, 0.45], [-1.45, 1.85, 0.5]]
const ROCKS = [[1.72, -1.72, 0.25], [1.42, -1.98, 0.16], [-0.75, 2.12, 0.19], [0.45, 2.3, 0.12], [-1.8, -1.72, 0.15]]

/** A round piece of jungle track for a dino to stand on. */
export function buildIsland(full: boolean): Group {
  const group = new Group()
  const random = dice(5)
  const add = (material: Material, parts: BufferGeometry[]) => join(group, material, parts, full)
  add(matte(full, '#ffffff', groundTexture(RADIUS)), [new CircleGeometry(RADIUS, full ? 96 : 40).rotateX(-Math.PI / 2)])
  add(matte(full, '#7a4a2b'), [cliff(full)])
  add(matte(full, '#d5402b'), curbs(1))
  add(matte(full, '#f6efdf'), curbs(0))
  add(matte(full, '#5f9a2c'), grass(random, full))
  add(matte(full, '#2f7d3a', null, DoubleSide), FERNS.flatMap(([x, z, size]) => fern(size, random, full).map((f) => f.translate(x, 0, z))))
  add(matte(full, '#8d8578'), ROCKS.map(([x, z, size]) => rock(size, random).translate(x, 0, z)))
  return group
}

/** The bumpy side of the island. */
function cliff(full: boolean): BufferGeometry {
  const outline = [[0.0001, -0.95], [RADIUS - 0.95, -0.72], [RADIUS - 0.32, -0.46], [RADIUS - 0.05, -0.2], [RADIUS + 0.05, -0.08], [RADIUS, 0]]
  const shape = new LatheGeometry(outline.map(([a, b]) => new Vector2(a, b)), full ? 72 : 28)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > -0.1) continue
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const bump = 1 + 0.045 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 2)
    p.setXYZ(i, p.getX(i) * bump, p.getY(i) * bump, p.getZ(i) * bump)
  }
  shape.computeVertexNormals()
  return shape
}

/** Every second block of the striped curbs along the track, starting at `first`. */
function curbs(first: number): BufferGeometry[] {
  const places = Array.from({ length: 6 }, (_, i) => -2.2 + (i * 2 + first) * 0.4)
  const fits = places.filter((x) => Math.hypot(Math.abs(x) + 0.2, TRACK + 0.1) < RADIUS - 0.03)
  return [-1, 1].flatMap((side) => fits.map((x) => new BoxGeometry(0.392, 0.1, 0.17).translate(x, 0.035, TRACK * side)))
}

function grass(random: () => number, full: boolean): BufferGeometry[] {
  return Array.from({ length: full ? 170 : 45 }, () => {
    const z = TRACK + 0.22 + random() * 0.7
    const reach = Math.sqrt(Math.max(0, (RADIUS - 0.12) ** 2 - z * z))
    const [x, side] = [(random() * 2 - 1) * reach, random() < 0.5 ? -1 : 1]
    return tuft(random).map((blade) => blade.translate(x, 0, z * side))
  }).flat()
}
