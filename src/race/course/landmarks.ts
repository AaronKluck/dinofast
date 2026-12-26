import { CatmullRomCurve3, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, Matrix4, Mesh, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { dice } from '../../world/random'
import type { Biome, Course } from '../courses'
import { HALF } from '../stream'
import { painted, type Piece } from './trees'

/** Around the middle of where it stands. x is along the road, and z is to the right. */
type Landmark = (random: () => number, full: boolean) => Piece[]

/** Landmarks near each other are drawn together, for this distance along the road. */
const STRETCH = 170
/** From one landmark beside the road to the next. */
const APART = 34

const tube = (points: number[][], thick: number, full: boolean): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))), full ? 20 : 9, thick, full ? 8 : 5)
const ball = (x: number, y: number, z: number, size: number, tall: number, full: boolean): BufferGeometry =>
  new SphereGeometry(size, full ? 18 : 9, full ? 12 : 6).scale(1, tall, 1).translate(x, y, z)
const stone = (x: number, y: number, z: number, size: number, turn: number): BufferGeometry =>
  mergeVertices(new DodecahedronGeometry(size, 0)).rotateY(turn).rotateX(turn * 2).scale(1.1, 0.85, 1).translate(x, y, z)

/** The ribs of a giant that cars drive through. */
const ribs = (wide: number, tall: number, count: number, color: string): Landmark => (_, full) => {
  const long = count * tall * 0.24
  const shapes = Array.from({ length: count }, (_, i) => {
    const size = 0.78 + 0.22 * Math.sin((i / (count - 1)) * Math.PI)
    const x = (i / (count - 1) - 0.5) * long
    return [-1, 1].map((side) =>
      tube([[x, tall * size, 0], [x, tall * size * 0.93, side * wide * 0.5], [x + 0.2, tall * size * 0.55, side * wide * 0.98], [x + 0.5, -0.3, side * wide * 0.86]], tall * 0.032, full))
  }).flat()
  const back = Array.from({ length: count * 2 }, (_, i) => ball((i / (count * 2 - 1) - 0.5) * long * 1.12, tall * (0.8 + 0.22 * Math.sin((i / (count * 2 - 1)) * Math.PI)), 0, tall * 0.07, 0.9, full))
  return [[mergeGeometries([...shapes, ...back]), color]]
}

/** A tree that fell over the road, high enough to drive under. */
const fallenTree: Landmark = (random, full) => {
  const trunk = new CylinderGeometry(1.05, 1.5, 31, full ? 12 : 7).rotateX(Math.PI / 2 - 0.09).translate(0, 8, 0)
  const branch = new CylinderGeometry(0.25, 0.5, 5, 6).rotateX(0.9).translate(0.4, 10.2, -8)
  const props = [stone(0, 2, 13.4, 3.6, 1), stone(0.5, 5.6, 13.2, 2.4, 2), stone(0, 2.6, -13.6, 4, 3), stone(0.3, 6.6, -13.6, 2.7, 4)]
  const moss = Array.from({ length: 6 }, (_, i) => ball((random() - 0.5) * 0.8, 9.2 + (2.5 - i) * -0.36, -10 + i * 4, 1.5, 0.34, full))
  const vines = Array.from({ length: 7 }, (_, i) => new CylinderGeometry(0.05, 0.05, 1.2 + random() * 1.4, 4).translate((random() - 0.5) * 1.6, 6.4, -9 + i * 3))
  return [[mergeGeometries([trunk, branch]), '#6b4a30'], [mergeGeometries(props), '#7d7a68'], [mergeGeometries([...moss, ...vines]), '#5f9a38']]
}

/** A bridge of rock that the wind or the water has carved. */
const rockArch = (color: string, top: string): Landmark => (random, full) => {
  const shape = tube([[0.6, -1, -13], [0, 5.5, -11.6], [-0.4, 9.6, -5], [0.3, 9.9, 3], [0, 6.6, 11], [0.4, -1, 13.4]], 2, full)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1.1 + 0.25 * Math.sin(p.getZ(i) * 1.7)), p.getY(i) + 0.35 * Math.sin(p.getZ(i) * 2.3 + p.getX(i)), p.getZ(i) + 0.3 * Math.sin(p.getY(i) * 1.9))
  shape.computeVertexNormals()
  const feet = Array.from({ length: 6 }, (_, i) => stone((random() - 0.5) * 5, 0.5, (i % 2 ? 1 : -1) * (12.5 + random() * 3), 1.2 + random(), i))
  const caps = [-6, -1, 4].map((z) => ball(0, 11.5 - Math.abs(z) * 0.12, z, 2, 0.22, full))
  return [[mergeGeometries([shape, ...feet]), color], [mergeGeometries(caps), top]]
}

const nest: Landmark = (random, full) => {
  const rings = [0, 1, 2].map((i) => new TorusGeometry(1.9 - i * 0.12, 0.42, full ? 7 : 5, full ? 20 : 11).rotateX(Math.PI / 2).rotateZ((random() - 0.5) * 0.12).translate(0, 0.35 + i * 0.4, 0))
  const eggs = [[0.6, 0.3], [-0.55, 0.65], [-0.1, -0.7]].map(([x, z]) => ball(x, 1.35, z, 0.62, 1.35, full))
  return [[mergeGeometries(rings), '#8a6238'], [mergeGeometries(eggs), '#f3e6c4']]
}

const mushrooms: Landmark = (random, full) => {
  const each = [[0, 0, 4.2], [1.9, 1.3, 2.7], [-1.5, 1.5, 2], [0.9, -1.7, 1.6]].map(([x, z, tall]) => ({ x, z, tall: tall * (0.85 + random() * 0.3) }))
  const stems = each.map(({ x, z, tall }) => new CylinderGeometry(tall * 0.09, tall * 0.14, tall, full ? 10 : 6).translate(x, tall / 2, z))
  const caps = each.map(({ x, z, tall }) => new SphereGeometry(tall * 0.46, full ? 18 : 10, full ? 8 : 4, 0, 7, 0, Math.PI / 2).scale(1, 0.72, 1).translate(x, tall * 0.9, z))
  const dots = each.flatMap(({ x, z, tall }) => [0, 1.3, 2.6, 3.9, 5.2].map((a) => ball(x + Math.cos(a) * tall * 0.31, tall * 1.13, z + Math.sin(a) * tall * 0.31, tall * 0.065, 0.7, full)))
  return [[mergeGeometries(stems), '#f1e2c0'], [mergeGeometries(caps), '#d5402b'], [mergeGeometries(dots), '#fff6df']]
}

const crystals = (color: string): Landmark => (random) => {
  const shapes = Array.from({ length: 8 }, (_, i) => {
    const tall = i ? 1.4 + random() * 2.4 : 4.8
    return mergeGeometries([new CylinderGeometry(tall * 0.13, tall * 0.1, tall * 0.75, 6).translate(0, tall * 0.37, 0), new ConeGeometry(tall * 0.13, tall * 0.25, 6).translate(0, tall * 0.87, 0)])
      .rotateZ(i ? -0.25 - random() * 0.4 : 0.06).rotateY(i * 0.9)
  })
  return [[mergeGeometries(shapes), color], [mergeGeometries([0, 2, 4].map((a) => stone(Math.cos(a) * 1.2, 0.2, Math.sin(a) * 1.2, 0.8, a))), '#4a4046']]
}

const boulders = (color: string, top: string): Landmark => (random, full) => {
  const places = [[0, 1.4, 0, 2.4], [2.4, 0.8, 0.9, 1.5], [-1.9, 0.7, 1.4, 1.3], [0.4, 3.6, 0.1, 1.5]]
  return [[mergeGeometries(places.map(([x, y, z, size]) => stone(x, y, z, size, random() * 6))), color], [ball(0.4, 4.6, 0.1, 1, 0.3, full), top]]
}

/** Old tires in stacks, as beside a real race track. */
const tires: Landmark = (_, full) => {
  const stack = (x: number, z: number, count: number, odd: number) =>
    Array.from({ length: count }, (_, i) => i).filter((i) => i % 2 === odd).map((i) => new TorusGeometry(0.62, 0.3, full ? 8 : 5, full ? 18 : 10).rotateX(Math.PI / 2).translate(x, 0.3 + i * 0.56, z))
  const all = (odd: number) => mergeGeometries([[-1.9, 0, 3], [0, 0.2, 4], [1.9, 0, 3], [0.9, 1.7, 2]].flatMap(([x, z, count]) => stack(x, z, count, odd)))
  return [[all(0), '#26282c'], [all(1), '#f6efdf']]
}

/** What stands beside each track. */
const BESIDE: Record<Biome, Landmark[]> = {
  jungle: [mushrooms, nest, tires, boulders('#7d7a68', '#5f9a38')],
  river: [boulders('#8d9a98', '#4a9a5a'), crystals('#6fd0d6'), nest, tires],
  meadow: [ribs(2.4, 3.6, 6, '#f3e8cd'), nest, tires, boulders('#c49a62', '#dcc07a')],
  volcano: [crystals('#ff6a2a'), boulders('#3f363c', '#8f8380'), tires, ribs(2.4, 3.4, 5, '#cfc3b4')],
}
/** What the road goes through, at some parts of the lap. These need a part of the road that is almost straight, or they would stand on it. */
export const THROUGH: Record<Biome, [at: number, landmark: Landmark][]> = {
  jungle: [[0.09, fallenTree], [0.78, fallenTree]],
  river: [[0.07, rockArch('#7f8d8b', '#4a9a5a')], [0.67, fallenTree]],
  meadow: [[0.08, ribs(11.5, 10.5, 9, '#f3e8cd')], [0.53, rockArch('#c08a50', '#dcb878')]],
  volcano: [[0.045, rockArch('#3f363c', '#5a4d50')], [0.62, ribs(11.5, 10.5, 8, '#d8cbbb')]],
}

/** Big things to remember a place by. */
export function buildLandmarks(course: Course, full: boolean): Group {
  const { id, track } = course
  const random = dice(41)
  const { material } = painted(full, [])
  const placed = [...THROUGH[id].map(([part, landmark]) => ({ landmark, distance: part * track.length, side: 0, turn: 0 })), ...beside(course, random)]
  const shapes = placed.map(({ landmark, distance, side, turn }) => {
    const { x, z, angle } = track.beside(distance, side)
    const at = new Matrix4().makeRotationY(angle + turn).setPosition(x, 0, z)
    return { distance, shape: painted(full, landmark(random, full)).shape.applyMatrix4(at) }
  })
  const group = new Group()
  for (let from = 0; from < track.length; from += STRETCH) {
    const near = shapes.filter(({ distance }) => distance >= from && distance < from + STRETCH)
    if (near.length) group.add(new Mesh(mergeGeometries(near.map(({ shape }) => shape)), material))
  }
  for (const mesh of group.children) mesh.receiveShadow = full
  return group
}

/** One every now and then, wherever no other part of the road and no stream is close. */
function beside({ id, track, hazard }: Course, random: () => number) {
  const landmarks = BESIDE[id]
  const places = Array.from({ length: Math.ceil(track.length / APART) }, (_, i) => ({
    landmark: landmarks[Math.floor(random() * landmarks.length)],
    distance: i * APART + random() * 14,
    side: (12.5 + random() * 2.5) * (random() < 0.5 ? -1 : 1),
    turn: random() * 6,
  }))
  return places.filter(({ distance, side }) => {
    const { x, z } = track.beside(distance, side)
    return track.distanceTo(x, z) > 11.5 && !(hazard && hazard.stream.away(x, z) < HALF + 3.5)
  })
}
