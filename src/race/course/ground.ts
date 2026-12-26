import { Color, Mesh } from 'three'
import { matte } from '../../world/light'
import { dice } from '../../world/random'
import type { Course } from '../courses'
import { SLOTS } from '../field'
import { ROAD, WALL, type Track } from '../track'
import { MARKS, type Mark, type Walker } from './marks'
import { hasCurb } from './road'
import { Flat } from './shape'
import { onSheet, stampSheet, type Stamp } from './stamps'

/** Just above the road, and below the curbs and puddles. */
const HEIGHT = 0.045
/** Between the left and the right wheels of a car. */
const WHEELS = 1.7
/** Bends that are at least this sharp make cars skid. */
const SKIDDING = 0.022

/** A stamp on the ground. `turn` is how far its right side points away from the way the road goes, to the right. */
interface Print {
  stamp: Stamp
  distance: number
  side: number
  long: number
  wide: number
  turn: number
  color: string
  strength: number
}

type Random = () => number

/** Everything that others left on the ground: tire marks from older races, footprints, leaves, bones and so on. */
export function buildGround(course: Course, full: boolean): Mesh {
  const { id, track } = course
  const [flat, random, marks] = [new Flat(), dice(id.length * 7), MARKS[id]]
  const prints = [
    ...marks.scattered.flatMap((mark) => scatter(track, mark, random)),
    ...(marks.fringe ? fringes(course, marks.fringe, random) : []),
    ...skids(track, marks.rubber, random),
    ...marks.walkers.flatMap((walker, i) => trails(track, walker, marks.prints, i / marks.walkers.length, random)),
  ]
  for (const print of prints) press(flat, track, print)
  const material = Object.assign(matte(full, '#ffffff', stampSheet(full)), { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const mesh = new Mesh(flat.build(), material)
  mesh.receiveShadow = true
  mesh.renderOrder = -0.5
  return mesh
}

const between = (random: Random, [from, to]: [number, number]) => from + random() * (to - from)

function scatter(track: Track, { stamp, color, strength, often, size, long = 1, where }: Mark, random: Random): Print[] {
  return Array.from({ length: Math.round((often * track.length) / 100) }, () => {
    const [wide, right] = [between(random, size), random() < 0.5 ? -1 : 1]
    const side = { road: (random() * 2 - 1) * (ROAD - wide / 2), edge: right * (ROAD + random() - 0.5), land: right * (WALL + 3 + random() * 14) }[where]
    // Long ones follow the road.
    const turn = long > 1 ? (random() - 0.5) * 0.5 : random() * 6
    return { stamp, distance: random() * track.length, side, long: wide * long, wide, turn, color, strength }
  })
}

/** Grass over the edges, in some places more than in others, but not over curbs. */
function fringes(course: Course, color: string, random: Random): Print[] {
  const { track } = course
  const places = Array.from({ length: Math.round(track.length / 2.4) }, (_, i) => i * 2.4 + random())
  return [-1, 1].flatMap((right) =>
    places
      .filter((distance) => !hasCurb(course, distance) && random() < 0.8)
      .map((distance) => {
        const wide = 1 + random() * 1.3
        // It grows in from the right, so on the left it has to be turned around.
        return { stamp: 'fringe' as const, distance, side: right * (ROAD + 0.15 - wide / 2 + 0.3), long: 3.4, wide, turn: right > 0 ? 0 : Math.PI, color, strength: 1 }
      }),
  )
}

/** Tire marks: in bends, where cars wait at the start, and wherever someone spun around. */
function skids(track: Track, color: string, random: Random): Print[] {
  const few = (count: number) => Array.from({ length: count }, (_, i) => ((i + random() * 0.8) / count) * track.length)
  const aside = (wide: number) => (random() - 0.5) * wide
  return [
    ...bendSkids(track, color, random),
    ...SLOTS.flatMap(([behind, side]) => pair({ stamp: 'skid', distance: 4 - behind, side, long: 9, turn: 0, color, strength: 0.8 })),
    ...few(9).flatMap((distance) => pair({ stamp: 'tread', distance, side: aside(7), long: 14 + random() * 14, turn: aside(0.12), color, strength: 0.6 })),
    ...few(4).map((distance): Print => ({ stamp: 'donut', distance, side: aside(3), long: 6.5, wide: 6.5, turn: random() * 6, color, strength: 0.8 })),
  ]
}

/** Many in sharp bends, and a few elsewhere. */
function bendSkids(track: Track, color: string, random: Random): Print[] {
  const found: Print[] = []
  for (let distance = 0; distance < track.length; distance += 5) {
    const { bend } = track.at(distance)
    const sharp = Math.abs(bend) > SKIDDING
    if (random() > (sharp ? 0.6 : 0.09)) continue
    // Cars slide towards the outside of the bend, which is on the right when it goes left.
    const turn = sharp ? Math.sign(bend) * (0.05 + random() * 0.13) : (random() - 0.5) * 0.2
    found.push(...pair({ stamp: 'skid', distance, side: (random() - 0.5) * 7, long: 7 + random() * 12, turn, color, strength: 0.45 + random() * 0.4 }))
  }
  return found
}

/** One mark for the wheels on each side. */
const pair = (print: Omit<Print, 'wide'>): Print[] => [-1, 1].map((wheel) => ({ ...print, side: print.side + (wheel * WHEELS) / 2, wide: 0.62 }))

/** Three walks for each walker: they cross the road at an angle, or follow it for a while. */
function trails(track: Track, { stamp, size, step, wide }: Walker, color: string, from: number, random: Random): Print[] {
  return [0, 1, 2].flatMap((i) => {
    const right = random() < 0.5 ? -1 : 1
    const turn = right * (i === 1 ? 0.12 : 0.6 + random() * 0.8)
    const start = ((i + from + random() * 0.2) / 3) * track.length
    const steps = Math.ceil((i === 1 ? 45 : 26 / Math.abs(Math.sin(turn))) / step)
    return Array.from({ length: steps }, (_, k) => {
      const [along, aside] = [k * step, ((k % 2) - 0.5) * wide]
      const side = -right * (i === 1 ? 3 : 13) + Math.sin(turn) * along + Math.cos(turn) * aside
      return { stamp, distance: start + Math.cos(turn) * along - Math.sin(turn) * aside, side, long: size, wide: size, turn, color, strength: 0.75 }
    })
  })
}

/** Presses a stamp into the ground. Long ones bend along with the road. */
function press(flat: Flat, track: Track, { stamp, distance, side, long, wide, turn, color, strength }: Print): void {
  const rgb = [...new Color(color).toArray(), strength]
  const rows = Math.max(1, Math.ceil(long / 3.5))
  const first = flat.corners
  for (let i = 0; i <= rows; i++) {
    for (const across of [0, 1]) {
      const [along, aside] = [(i / rows - 0.5) * long, (across - 0.5) * wide]
      const { x, z } = track.beside(distance + Math.cos(turn) * along - Math.sin(turn) * aside, side + Math.sin(turn) * along + Math.cos(turn) * aside)
      flat.corner(x, HEIGHT, z, ...onSheet(stamp, i / rows, across), rgb)
    }
    const n = first + i * 2
    if (i < rows) flat.square(n, n + 1, n + 2, n + 3)
  }
}
