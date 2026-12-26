import { Group, Mesh, type BufferGeometry, type CanvasTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { noise } from '../../world/noise'
import type { Course } from '../courses'
import { ROAD, type Track } from '../track'
import { HALF } from '../stream'
import { withGlow } from './land'
import { Flat } from './shape'
import { paintSurface, SURFACES } from './surfaces'
import { paintTexture } from './textures'

/** The road is made of pieces this long, with corners at these places across it. */
const ROW = 1.5
const LANES = [-ROAD, -ROAD / 2, 0, ROAD / 2, ROAD]
/** Only bends that are at least this sharp have curbs. */
const SHARP = 0.012

/** The road, and curbs in its bends. */
export function buildRoad(course: Course, full: boolean): Group {
  const { id, track } = course
  const { road, curb } = SURFACES[id]
  const surface = matte(full, '#ffffff', paintSurface(road, full))
  surface.vertexColors = true
  const strip = new Mesh(ribbon(track, LANES, 0.03, () => true, tone()), withGlow(surface, id, full))
  const curbs = new Mesh(mergeGeometries([-1, 1].map((side) => buildCurb(course, side))), matte(full, '#ffffff', stripes(curb)))
  for (const mesh of [strip, curbs]) mesh.receiveShadow = full
  return new Group().add(strip, curbs)
}

export const hasCurb = ({ track, hazard }: Course, distance: number): boolean =>
  !hazard?.stream.crosses(distance, HALF + 2) && [-9, 0, 9].some((d) => Math.abs(track.at(distance + d).bend) > SHARP)

function buildCurb(course: Course, side: number): BufferGeometry {
  const lanes = [ROAD - 0.25, ROAD + 0.35].map((lane) => lane * side)
  return ribbon(course.track, side < 0 ? lanes.reverse() : lanes, 0.07, (at) => hasCurb(course, at))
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
