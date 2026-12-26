import { BoxGeometry, CylinderGeometry, Group, Mesh, PlaneGeometry, type CanvasTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { ROAD, type Track } from '../track'
import { paintTexture, stretched } from './textures'

/** A checkered line on the road. */
export function buildLine(track: Track, full: boolean): Mesh {
  const line = new Mesh(new PlaneGeometry(3, ROAD * 2).rotateX(-Math.PI / 2).translate(0, 0.05, 0), matte(full, '#ffffff', stretched(checks(), 1, 4)))
  line.receiveShadow = true
  return atStart(line, track)
}

/** A banner to drive under. */
export function buildBanner(track: Track, full: boolean): Group {
  const banner = new Mesh(new BoxGeometry(0.3, 1.7, ROAD * 2 + 3).translate(0, 6.6, 0), matte(full, '#ffffff', stretched(checks(), 8, 1)))
  const posts = [-1, 1].map((side) => new CylinderGeometry(0.28, 0.36, 7.6, 10).translate(0, 3.8, (ROAD + 1.4) * side))
  return atStart(new Group().add(banner, new Mesh(mergeGeometries(posts), matte(full, '#8a5a33'))), track)
}

function atStart<T extends Group | Mesh>(thing: T, track: Track): T {
  const { x, z, angle } = track.at(0)
  thing.position.set(x, 0, z)
  thing.rotation.y = angle
  return thing
}

const checks = (): CanvasTexture =>
  paintTexture(128, (c) => {
    c.fillStyle = '#f6efdf'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#22262b'
    for (let i = 0; i < 64; i++) if ((i + Math.floor(i / 8)) % 2) c.fillRect((i % 8) * 16, Math.floor(i / 8) * 16, 16, 16)
  })
