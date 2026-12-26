import { BoxGeometry, CylinderGeometry, Group, Mesh, PlaneGeometry, type BufferGeometry, type CanvasTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { noise } from '../../world/noise'
import type { Course } from '../courses'
import { ROAD, type Track } from '../track'
import { withGlow } from './land'
import { Flat } from './shape'
import { paintSurface, SURFACES } from './surfaces'
import { paintTexture, stretched } from './textures'

/** The road is made of pieces this long, with corners at these places across it. */
const ROW = 1.5
const LANES = [-ROAD, -ROAD / 2, 0, ROAD / 2, ROAD]
/** Only bends that are at least this sharp have curbs. */
const SHARP = 0.012

/** The road, curbs in its bends, and the start line. */
export function buildRoad({ id, track }: Course, full: boolean): Group {
  const { road, curb } = SURFACES[id]
  const surface = matte(full, '#ffffff', paintSurface(road, full))
  surface.vertexColors = true
  const strip = new Mesh(ribbon(track, LANES, 0.03, () => true, tone()), withGlow(surface, id, full))
  const curbs = new Mesh(mergeGeometries([-1, 1].map((side) => buildCurb(track, side))), matte(full, '#ffffff', stripes(curb)))
  for (const mesh of [strip, curbs]) mesh.receiveShadow = full
  return new Group().add(strip, curbs, startLine(track, full))
}

export const hasCurb = (track: Track, distance: number): boolean => [-9, 0, 9].some((d) => Math.abs(track.at(distance + d).bend) > SHARP)

function buildCurb(track: Track, side: number): BufferGeometry {
  const lanes = [ROAD - 0.25, ROAD + 0.35].map((lane) => lane * side)
  return ribbon(track, side < 0 ? lanes.reverse() : lanes, 0.07, (at) => hasCurb(track, at))
}

/** Lighter and darker places on the road, in big and small spots. */
function tone(): (x: number, z: number) => number {
  const [wide, small] = [noise(5, 38), noise(9, 7)]
  return (x, z) => 0.7 + wide(x, z) * 0.34 + small(x, z) * 0.22
}

/** A strip along the road wherever it `shows`, with corners at some places across it. */
function ribbon(track: Track, lanes: number[], height: number, shows: (distance: number) => boolean, light: (x: number, z: number) => number = () => 1): BufferGeometry {
  const flat = new Flat()
  const [rows, repeats] = [Math.round(track.length / ROW), Math.round(track.length / 12)]
  let before = false
  for (let i = 0; i <= rows; i++) {
    const distance = (i / rows) * track.length
    const here = shows(distance)
    if (here) {
      const first = flat.corners
      lanes.forEach((lane, k) => {
        const { x, z } = track.beside(distance, lane)
        const l = light(x, z)
        flat.corner(x, height, z, (i / rows) * repeats, k / (lanes.length - 1), [l, l, l])
        if (before && k) flat.square(first - lanes.length + k - 1, first - lanes.length + k, first + k - 1, first + k)
      })
    }
    before = here
  }
  return flat.build()
}

function stripes([one, other]: [string, string]): CanvasTexture {
  return paintTexture(64, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? one : other
      c.fillRect(i * 8, 0, 8, 64)
    }
  })
}

/** A checkered line, and a banner to drive under. */
function startLine(track: Track, full: boolean): Group {
  const group = new Group()
  const { x, z, angle } = track.at(0)
  group.position.set(x, 0, z)
  group.rotation.y = angle
  const checks = paintTexture(128, (c) => {
    c.fillStyle = '#f6efdf'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#22262b'
    for (let i = 0; i < 64; i++) if ((i + Math.floor(i / 8)) % 2) c.fillRect((i % 8) * 16, Math.floor(i / 8) * 16, 16, 16)
  })
  const line = new Mesh(new PlaneGeometry(3, ROAD * 2).rotateX(-Math.PI / 2).translate(0, 0.05, 0), matte(full, '#ffffff', stretched(checks, 1, 4)))
  const banner = new Mesh(new BoxGeometry(0.3, 1.7, ROAD * 2 + 3).translate(0, 6.6, 0), matte(full, '#ffffff', stretched(checks, 8, 1)))
  const posts = [-1, 1].map((side) => new CylinderGeometry(0.28, 0.36, 7.6, 10).translate(0, 3.8, (ROAD + 1.4) * side))
  const wood = new Mesh(mergeGeometries(posts), matte(full, '#8a5a33'))
  for (const mesh of [banner, wood]) mesh.castShadow = full
  return group.add(line, banner, wood)
}
