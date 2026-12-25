import { CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { fern, rock } from '../../world/plants'
import { dice } from '../../world/random'
import { WALL, type Track } from '../track'

/** Scenery is grouped by this distance along the road, so that groups out of view are not drawn. */
const STRETCH = 70

/** Something placed many times: beside the road, on the ground, turned and sized at random. */
interface Planted {
  distance: number
  x: number
  z: number
  turn: number
  size: number
}

interface Part {
  shape: BufferGeometry
  material: Material
}

/** Bushes along the road, and trees, ferns and rocks further out. */
export function buildPlants(track: Track, full: boolean): Group {
  const group = new Group()
  const random = dice(21)
  const add = (places: Planted[], parts: Part[]) => plant(group, track, places, parts)
  add(bushes(track, random), [{ shape: bush(random, full), material: matte(full, '#3f8f35') }])
  add(beyond(track, random, full ? 230 : 110, 17, 55), tree(random, full))
  const leaves = matte(full, '#2f7d3a', null, DoubleSide)
  add(beyond(track, random, full ? 170 : 70, 11, 26), [{ shape: mergeGeometries(fern(2.4, random, full)), material: leaves }])
  add(beyond(track, random, 60, 11, 40), [{ shape: rock(1.6, random), material: matte(full, '#8d8578') }])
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

/** Random places at least `near` from every part of the road, and at most `far` from some part. */
function beyond(track: Track, random: () => number, count: number, near: number, far: number): Planted[] {
  const found: Planted[] = []
  while (found.length < count) {
    const distance = random() * track.length
    const { x, z } = track.beside(distance, (near + random() * (far - near)) * (random() < 0.5 ? -1 : 1))
    if (track.distanceTo(x, z) >= near) found.push({ distance, x, z, turn: random() * 6, size: 0.75 + random() * 0.6 })
  }
  return found
}

function plant(to: Group, track: Track, places: Planted[], parts: Part[]): void {
  for (let from = 0; from < track.length; from += STRETCH) {
    const near = places.filter((p) => p.distance >= from && p.distance < from + STRETCH)
    if (near.length) for (const part of parts) to.add(copies(part, near))
  }
}

function copies({ shape, material }: Part, places: Planted[]): InstancedMesh {
  const mesh = new InstancedMesh(shape, material, places.length)
  places.forEach(({ x, z, turn, size }, i) => {
    const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn)
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(x, 0, z), spin, new Vector3(size, size, size)))
  })
  mesh.computeBoundingSphere()
  return mesh
}

/** Three bumpy balls of leaves. */
function bush(random: () => number, full: boolean): BufferGeometry {
  const balls = [[0, 0.7, 0, 1.25], [0.9, 0.5, 0.5, 0.9], [-0.8, 0.55, -0.45, 1]].map(([x, y, z, size]) => {
    const ball = mergeVertices(new IcosahedronGeometry(size, full ? 3 : 1).deleteAttribute('uv').deleteAttribute('normal'))
    const p = ball.getAttribute('position')
    const lumps = random() * 6
    for (let i = 0; i < p.count; i++) {
      const grow = 1 + 0.1 * Math.sin(p.getX(i) * 7 + lumps) * Math.sin(p.getY(i) * 7 + lumps) * Math.sin(p.getZ(i) * 7) * 2
      p.setXYZ(i, p.getX(i) * grow, p.getY(i) * grow * 0.9, p.getZ(i) * grow)
    }
    return ball.translate(x, y, z)
  })
  const shape = mergeGeometries(balls)
  shape.computeVertexNormals()
  return shape
}

/** A palm-like tree from the time of the dinosaurs: a bent trunk with rings, and a crown of big leaves. */
function tree(random: () => number, full: boolean): Part[] {
  const rings = Array.from({ length: 9 }, (_, i) => new CylinderGeometry(0.42 - i * 0.02, 0.3 - i * 0.015, 1.05, full ? 9 : 6).translate(0.012 * i * i, 0.5 + i * 0.95, 0))
  const crown = [...fern(5.2, random, full), ...fern(3.8, random, full).map((f) => f.rotateY(0.3))].map((f) => f.scale(1, 0.75, 1).translate(0.8, 8.4, 0))
  return [
    { shape: mergeGeometries(rings), material: matte(full, '#87603c') },
    { shape: mergeGeometries(crown), material: matte(full, '#3a8a3c', null, DoubleSide) },
  ]
}
