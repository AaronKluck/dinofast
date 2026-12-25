import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three'
import type { Track } from '../track'

/** Scenery is grouped by this distance along the road, so that groups out of view are not drawn. */
const STRETCH = 70

/** Something placed many times: beside the road, on the ground, turned and sized at random. */
export interface Planted {
  distance: number
  x: number
  z: number
  turn: number
  size: number
}

export interface Part {
  shape: BufferGeometry
  material: Material
}

/** Random places at least `near` from every part of the road, and at most `far` from some part. */
export function beyond(track: Track, random: () => number, count: number, near: number, far: number): Planted[] {
  const found: Planted[] = []
  while (found.length < count) {
    const distance = random() * track.length
    const { x, z } = track.beside(distance, (near + random() * (far - near)) * (random() < 0.5 ? -1 : 1))
    if (track.distanceTo(x, z) >= near) found.push({ distance, x, z, turn: random() * 6, size: 0.75 + random() * 0.6 })
  }
  return found
}

export function plant(to: Group, track: Track, places: Planted[], part: Part): void {
  for (let from = 0; from < track.length; from += STRETCH) {
    const near = places.filter((p) => p.distance >= from && p.distance < from + STRETCH)
    if (near.length) to.add(copies(part, near))
  }
}

export function copies({ shape, material }: Part, places: Planted[]): InstancedMesh {
  const mesh = new InstancedMesh(shape, material, places.length)
  places.forEach(({ x, z, turn, size }, i) => {
    const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn)
    mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(x, 0, z), spin, new Vector3(size, size, size)))
  })
  mesh.computeBoundingSphere()
  return mesh
}
