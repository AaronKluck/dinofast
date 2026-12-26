import { BoxGeometry, BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte } from '../../world/light'
import { RAMP } from '../jump'
import type { Lava } from '../lava'
import { HALF } from '../stream'
import type { Track } from '../track'
import { buildFlow, buildStones, paintFloating, type Across } from './flow'
import { onRoad } from './planting'
import { paintTexture } from './textures'

/** Above everything flat, because shadows do not darken what glows. */
const HEIGHT = 0.085
const ACROSS: Across = [
  [-HALF - 1.4, '#ff5a14', 0], [-HALF - 0.3, '#c22a08', 0.9], [-HALF + 0.5, '#ff6a12', 1], [0, '#ffc93a', 1],
  [HALF - 0.5, '#ff6a12', 1], [HALF + 0.3, '#c22a08', 0.9], [HALF + 1.4, '#ff5a14', 0],
]
/** A ramp ends a bit before the edge where cars can still use it. */
const WIDE = (RAMP.half - 0.3) * 2

/** The lava itself, with stones on its banks. */
export function buildLava({ stream }: Lava, track: Track, full: boolean): Group {
  const crust = paintFloating(26, ['#ffffff', '#5a1408'], [3, 11], 26)
  const lava = buildFlow(stream, ACROSS, HEIGHT, new MeshBasicMaterial({ map: crust }), crust, -0.07)
  lava.renderOrder = -0.35
  return new Group().add(lava, buildStones(stream, track, '#3b3238', full))
}

/** Wooden ramps, with bright arrows that point where to go. */
export function buildRamps({ ramps }: Lava, track: Track, full: boolean): Group {
  const each = (shape: () => BufferGeometry) => mergeGeometries(ramps.map(({ lip, side }) => onRoad(shape().translate(-RAMP.long / 2, 0, 0), track, lip, side)))
  const top = new Mesh(each(slope), matte(full, '#ffffff', paintArrows()))
  const sides = new Mesh(each(frame), matte(full, '#6e4a2c'))
  for (const mesh of [top, sides]) mesh.receiveShadow = full
  return new Group().add(top, sides)
}

/** The part that cars drive on. */
const slope = (): BufferGeometry =>
  tilted(new PlaneGeometry(RAMP.long, WIDE).rotateX(-Math.PI / 2), 0)

/** Two beams under the edges, and a board at the high end. */
const frame = (): BufferGeometry =>
  mergeGeometries([
    ...[-1, 1].map((side) => tilted(new BoxGeometry(RAMP.long, 0.24, 0.22).translate(0, 0, (side * WIDE) / 2), 0.02)),
    new BoxGeometry(0.16, RAMP.high, WIDE).translate(RAMP.long / 2 - 0.1, RAMP.high / 2 - 0.02, 0),
  ])

/** Lifts a shape, more and more towards its front. */
function tilted(shape: BufferGeometry, above: number): BufferGeometry {
  const p = shape.getAttribute('position') as BufferAttribute
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + above + 0.03 + (p.getX(i) / RAMP.long + 0.5) * RAMP.high)
  shape.computeVertexNormals()
  return shape
}

/** Planks with two arrows. Forward is to the right in the picture. */
const paintArrows = (): CanvasTexture =>
  paintTexture(256, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#c48a4c' : '#b57c40'
      c.fillRect(i * 32, 0, 31, 256)
    }
    c.fillStyle = '#ffe14a'
    for (const x of [28, 134]) {
      c.beginPath()
      for (const [dx, y] of [[0, 40], [44, 40], [94, 128], [44, 216], [0, 216], [50, 128]]) c.lineTo(x + dx, y)
      c.fill()
    }
  })
