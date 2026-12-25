import { BufferAttribute, SphereGeometry, type BufferGeometry } from 'three'
import { topOf, type Field } from '../../sculpt/fields'
import { place } from '../parts/shapes'

const COUNT = 17
/** Where the first and the last plate are. */
const [FROM, TO] = [1.0, -1.95]
const BIGGEST = 0.7

/** Two rows of plates down the back, left and right by turns, as real ones had. Biggest over the hips. */
export function plates(body: Field, full: boolean): BufferGeometry[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const u = i / (COUNT - 1)
    const x = FROM + (TO - FROM) * u
    const y = topOf(body, x, 3)
    const slope = Math.atan2(topOf(body, x + 0.05, 3) - topOf(body, x - 0.05, 3), 0.1)
    const tall = BIGGEST * (0.22 + 0.78 * Math.sin(Math.PI * u ** 0.85) ** 1.3)
    const side = i % 2 ? 1 : -1
    return place(plate(tall, full), [x, y + tall * 0.36, side * (0.03 + tall * 0.16)], [side * 0.24, 0, slope * 0.8])
  })
}

/** A kite with soft edges, wide near the bottom and pointed at the top. */
function plate(tall: number, full: boolean): BufferGeometry {
  const shape = new SphereGeometry(1, full ? 20 : 8, full ? 14 : 6)
  const p = shape.getAttribute('position')
  const shade = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const grow = outline(y) / Math.max(0.05, Math.sqrt(1 - y * y))
    p.setXYZ(i, (x * grow * tall) / 2.45, (y * tall) / 2, z * grow * (0.035 + tall * 0.05))
    shade[i] = 0.5 + 0.25 * (y + 1)
  }
  shape.deleteAttribute('uv')
  shape.setAttribute('shade', new BufferAttribute(shade, 1))
  shape.computeVertexNormals()
  return shape
}

/** Half the width at a height from -1 to 1. */
const outline = (y: number): number => (y < -0.2 ? 0.5 + 0.5 * Math.sin(((y + 1) / 0.8) * (Math.PI / 2)) : ((1 - y) / 1.2) ** 0.8)
