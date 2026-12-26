import { Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three'
import { noise } from '../../world/noise'
import type { Track } from '../track'
import { vary } from './barriers'

/**
 * Scenery is grouped by distance along the road, so that groups out of view are not drawn. Simple shapes have
 * longer groups, because drawing a few too many of them is quicker than drawing more groups.
 */
const STRETCH = { simple: 220, detailed: 105 }
/** Up to this many corners, a shape is simple. */
const SIMPLE = 300

/** Something placed many times: beside the road, on the ground, turned and sized at random. */
export interface Planted {
  distance: number
  x: number
  z: number
  turn: number
  size: number
  /** Multiplied with the color of the material. */
  color: Color
}

export interface Part {
  shape: BufferGeometry
  material: Material
}

/** How wide the groves and clearings are. */
const GROVE = 30

/**
 * Random places at least `near` from every part of the road, and at most `far` from some part. A `share` of the `count`
 * places is used: many of them in groves, and few in the clearings between.
 */
export function beyond(track: Track, random: () => number, count: number, near: number, far: number, { share, color }: { share: number; color: Color }): Planted[] {
  const found: Planted[] = []
  const grove = noise(count, GROVE)
  for (let tried = 0; share > 0 && tried < count; ) {
    const { x, z } = track.beside(random() * track.length, (near + random() * (far - near)) * (random() < 0.5 ? -1 : 1))
    const { distance, away } = track.nearest(x, z)
    if (away < near) continue
    tried++
    if (random() < share * grove(x, z) ** 1.5 * 2.4) found.push({ distance, x, z, turn: random() * 6, size: 0.6 + random() * 0.85, color: vary(color, random) })
  }
  return found
}

export function plant(to: Group, track: Track, places: Planted[], part: Part): void {
  const stretch = part.shape.getAttribute('position').count > SIMPLE ? STRETCH.detailed : STRETCH.simple
  for (let from = 0; from < track.length; from += stretch) {
    const near = places.filter((p) => p.distance >= from && p.distance < from + stretch)
    if (near.length) to.add(copies(part, near))
  }
}

/** Moves a shape to a place on the road. Its x is along the road, and z is to the right. */
export function onRoad(shape: BufferGeometry, track: Track, distance: number, side: number): BufferGeometry {
  const { x, z, angle } = track.beside(distance, side)
  return shape.applyMatrix4(new Matrix4().makeRotationY(angle).setPosition(x, 0, z))
}

export function copies({ shape, material }: Part, places: Planted[]): InstancedMesh {
  const mesh = new InstancedMesh(shape, material, places.length)
  places.forEach(({ x, z, turn, size, color }, i) => {
    mesh.setColorAt(i, color)
    const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn)
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(x, 0, z), spin, new Vector3(size, size, size)))
  })
  mesh.computeBoundingSphere()
  return mesh
}
