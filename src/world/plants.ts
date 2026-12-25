import { ConeGeometry, DodecahedronGeometry, PlaneGeometry, type BufferGeometry } from 'three'

/** A few blades of grass. */
export function tuft(random: () => number): BufferGeometry[] {
  const near = () => (random() - 0.5) * 0.07
  return [0, 1, 2].map(() => {
    const tall = 0.1 + random() * 0.14
    const blade = new ConeGeometry(0.02, tall, 3).translate(0, tall / 2, 0)
    return blade.rotateZ((random() - 0.5) * 0.9).rotateY(random() * 6).translate(near(), 0, near())
  })
}

/** Nine bent leaves in a circle. Needs a material that shows both sides. */
export const fern = (size: number, random: () => number, full: boolean): BufferGeometry[] =>
  Array.from({ length: 9 }, (_, i) => frond(size * (0.8 + random() * 0.3), full).rotateY((i / 9) * Math.PI * 2 + random() * 0.4))

/** One bent leaf with zigzag edges. */
function frond(size: number, full: boolean): BufferGeometry {
  const steps = full ? 10 : 6
  const leaf = new PlaneGeometry(1, 1, steps, 2)
  const p = leaf.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [u, side] = [p.getX(i) + 0.5, p.getY(i) * 2]
    const notch = Math.round(u * steps) % 2 ? 1 : 0.62
    const wide = 0.15 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) * notch
    p.setXYZ(i, u * 0.85 * size, (Math.sin(u * 2.5) * 0.62 - Math.abs(side) * 0.05 * notch) * size, side * wide * size)
  }
  leaf.computeVertexNormals()
  return leaf
}

export const rock = (size: number, random: () => number): BufferGeometry =>
  new DodecahedronGeometry(size, 0).rotateY(random() * 6).rotateX(random() * 6).scale(1.15, 0.75, 1).translate(0, size * 0.3, 0)
