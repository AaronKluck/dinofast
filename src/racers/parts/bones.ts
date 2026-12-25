import { ConeGeometry, type BufferGeometry } from 'three'
import { topOf, type Field, type Point } from '../../sculpt/fields'
import { aim, both, place } from './shapes'

export interface TeethRow {
  /** How many on each side. */
  count: number
  size: number
  /** The height of the gum. */
  y: number
  /** From the back tooth to the front one. */
  from: number
  to: number
  /** Half the width of the jaw. */
  wide: number
  down: boolean
}

/** Teeth along both sides of a jaw, curving in at the front. */
export function teeth(row: TeethRow, full: boolean): BufferGeometry[] {
  return [-1, 1].flatMap((side) => Array.from({ length: row.count }, (_, i) => tooth(row, side, i, full)))
}

function tooth(row: TeethRow, side: number, i: number, full: boolean): BufferGeometry {
  const u = (i + 0.5) / row.count
  // Real dinosaur teeth were all different lengths.
  const tall = row.size * (0.75 + 0.5 * Math.abs(Math.sin(i * 2.3 + (row.down ? 0 : 1))))
  const x = row.from + (row.to - row.from) * Math.sin((u * Math.PI) / 2)
  const z = row.wide * (1 + 0.3 * (1 - u)) * Math.sqrt(1 - u ** 6) * side
  const y = row.y + (row.down ? -tall : tall) * 0.36
  return place(new ConeGeometry(tall * 0.34, tall, full ? 10 : 5), [x, y, z], [row.down ? Math.PI : 0, 0, 0])
}

/** The same claw on the left and the right. Also good for horns. */
export function claws(size: number, at: Point, towards: Point, full: boolean): BufferGeometry[] {
  const [left, right] = both(towards)
  return both(at).map((p, i) => aim(new ConeGeometry(size * 0.36, size, full ? 10 : 5), p, i ? right : left))
}

/** Small spines down the middle of the back, biggest between the shoulders and the hips. */
export function spines(body: Field, from: number, to: number, count: number, size: number, full: boolean): BufferGeometry[] {
  return Array.from({ length: count }, (_, i) => {
    const u = i / (count - 1)
    const x = from + (to - from) * u
    const y = topOf(body, x, 2.9)
    const slope = Math.atan2(topOf(body, x + 0.04, y + 0.3) - topOf(body, x - 0.04, y + 0.3), 0.08)
    const tall = size * (0.35 + 0.65 * Math.sin(Math.PI * (0.18 + u * 0.72)))
    const spine = new ConeGeometry(tall * 0.62, tall, full ? 7 : 4).scale(1.2, 1, 0.55)
    return place(spine, [x, y + tall * 0.32, 0], [0, 0, Math.max(-0.8, Math.min(0.8, slope)) + 0.22])
  })
}
