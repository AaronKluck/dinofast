import { BufferAttribute, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry, PlaneGeometry, BufferGeometry } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { fern } from '../../world/plants'
import type { Part } from './planting'

type Ball = [x: number, y: number, z: number, size: number]
const CROWN: Ball[] = [[0, 15, 0, 5], [4.4, 13.6, 1.5, 3.7], [-4, 14, -2.2, 3.9], [-0.6, 13.4, 4.4, 3.5], [1, 13.8, -4.5, 3.4]]

/** Three bumpy balls of leaves. */
export const bush = (random: () => number, full: boolean): BufferGeometry =>
  leafyBalls([[0, 0.7, 0, 1.25], [0.9, 0.5, 0.5, 0.9], [-0.8, 0.55, -0.45, 1]], random, full, 0.9)

/** A palm-like tree from the time of the dinosaurs: a bent trunk with rings, and a crown of big leaves. */
export function palm(random: () => number, full: boolean): Part {
  const rings = Array.from({ length: 9 }, (_, i) => new CylinderGeometry(0.42 - i * 0.02, 0.3 - i * 0.015, 1.05, full ? 9 : 6).translate(0.012 * i * i, 0.5 + i * 0.95, 0))
  const crown = [...fern(5.2, random, full), ...fern(3.8, random, full).map((f) => f.rotateY(0.3))].map((f) => f.scale(1, 0.75, 1).translate(0.8, 8.4, 0))
  return painted(full, [[mergeGeometries(rings), '#87603c'], [mergeGeometries(crown), '#3a8a3c']])
}

/** A giant with a wide crown that hangs over the road, and vines. */
export function giant(random: () => number, full: boolean): Part {
  const trunk = new CylinderGeometry(0.55, 0.85, 13, full ? 10 : 6).translate(0, 6.5, 0)
  const roots = Array.from({ length: 5 }, (_, i) => new CylinderGeometry(0.12, 0.5, 3.4, 4).rotateZ(0.42).translate(0.95, 1.3, 0).rotateY(i * 1.26 + random() * 0.5))
  const vines = Array.from({ length: 7 }, (_, i) => {
    const long = 3 + random() * 3.5
    return new PlaneGeometry(0.16, long).translate(2.6 + random() * 3, 12.4 - long / 2, 0).rotateY(i * 0.9)
  })
  return painted(full, [[mergeGeometries([trunk, ...roots]), '#6e543a'], [leafyBalls(CROWN, random, full, 0.6), '#3f9440'], [mergeGeometries(vines), '#5a9a3a']])
}

export type Piece = [shape: BufferGeometry, color: string]

/** Joins shapes of different colors into one, because drawing one is quicker than drawing several. */
export function painted(full: boolean, pieces: Piece[]): Part {
  const shapes = pieces.map(([shape, color]) => {
    const { count } = shape.getAttribute('position')
    const rgb = new Color(color).toArray()
    return shape.deleteAttribute('uv').setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => rgb).flat()), 3))
  })
  const material = matte(full, '#ffffff', null, DoubleSide)
  material.vertexColors = true
  return { shape: shapes.length ? mergeGeometries(shapes) : new BufferGeometry(), material }
}

function leafyBalls(balls: Ball[], random: () => number, full: boolean, flat: number): BufferGeometry {
  const shape = mergeGeometries(balls.map(([x, y, z, size]) => leafyBall(size, random() * 6, full, flat).translate(x, y, z)))
  shape.computeVertexNormals()
  return shape
}

function leafyBall(size: number, lumps: number, full: boolean, flat: number): BufferGeometry {
  const ball = mergeVertices(new IcosahedronGeometry(1, full ? 3 : 1).deleteAttribute('uv').deleteAttribute('normal'))
  const p = ball.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const grow = size * (1 + 0.2 * Math.sin(x * 8 + lumps) * Math.sin(y * 8 + lumps) * Math.sin(z * 8))
    p.setXYZ(i, x * grow, y * grow * flat, z * grow)
  }
  return ball
}
