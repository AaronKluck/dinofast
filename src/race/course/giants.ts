import { BufferAttribute, Color, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tint } from '../../racers/parts/shapes'
import { egg, limb, melt, mirror, type Field, type Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { matte } from '../../world/light'
import { dice } from '../../world/random'
import { TIP, type Giant, type Giants } from '../giants'
import type { Track } from '../track'
import { onRoad } from './planting'
import { paintTexture } from './textures'

/** Every giant has its own colors: its skin, the stripes on its back, and its belly. */
export const COLORS = [
  { skin: '#5f86b8', stripe: '#33538c', belly: '#dfe3d6' },
  { skin: '#5aa27c', stripe: '#2c6a55', belly: '#ece3bd' },
]
export type Colors = (typeof COLORS)[number]

/** Where the tail starts: how far from the middle of the road, and how high. */
export const RUMP = { out: 17, high: 8.2, thick: 2.05 }
/** The ground that has been hit many times, from the tip of the tail to the bushes. */
export const DENT = { from: TIP - 0.7, to: 9.2, wide: 4.6 }
/** Sculpting looks for creases as small as on a car, so giants are sculpted this many times smaller. */
const SMALLER = 6

/** The giants without their tails, which never move. In a shape, x is how far it is from the road, and z is along it. */
export function buildGiants({ all }: Giants, track: Track, full: boolean): Mesh {
  const shape = sculptGiant(full)
  const material = matte(full, '#ffffff')
  material.vertexColors = true
  const mesh = new Mesh(mergeGeometries(all.map((giant, i) => facing(mergeGeometries([paint(shape.clone(), COLORS[i]), ...details(full)]), track, giant))), material)
  mesh.receiveShadow = true
  return mesh
}

/** Broken ground where the tails land. */
export function buildDents({ all }: Giants, track: Track): Mesh {
  const each = all.map((giant) => facing(dent(), track, giant))
  const material = new MeshBasicMaterial({ map: paintTexture(256, paintCracks), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
  const mesh = new Mesh(mergeGeometries(each), material)
  mesh.renderOrder = -0.46
  return mesh
}

/** The flat place that a tail hits. */
export const dent = (): BufferGeometry =>
  new PlaneGeometry(DENT.to - DENT.from, DENT.wide).rotateX(-Math.PI / 2).translate((DENT.to + DENT.from) / 2, 0.065, 0)

/** How far a shape has to be turned from the way the road goes, so that its x points to where the giant is. */
export const turnOf = ({ right }: Giant): number => (-right * Math.PI) / 2

const facing = (shape: BufferGeometry, track: Track, giant: Giant): BufferGeometry => onRoad(shape.rotateY(turnOf(giant)), track, giant.distance, 0)

/** Dark stripes across the back that end above a light belly. `along` goes from the head to the tail. */
export function stripes(along: number, up: number): number {
  return Math.max(0, Math.min(1, Math.sin(along * 1.5) * 1.6 + 0.2)) * Math.max(0, Math.min(1, up * 1.6))
}

function sculptGiant(full: boolean): BufferGeometry {
  const field = body()
  const small: Field = (x, y, z) => field(x * SMALLER, y * SMALLER, z * SMALLER) / SMALLER
  const bounds = within([13 / SMALLER, 44 / SMALLER], [-0.6 / SMALLER, 29 / SMALLER], 6 / SMALLER)
  return sculpt(small, bounds, (full ? 0.5 : 0.95) / SMALLER).scale(SMALLER, SMALLER, SMALLER)
}

/** It looks back over its shoulder, to see who comes. */
function body(): Field {
  const neck: [Point, number][] = [[[33, 9.5, 0], 2.9], [[37.5, 13, 0], 2.1], [[39.6, 17.5, 0], 1.6], [[39, 22, 0], 1.3], [[36.6, 24.6, 0], 1.15]]
  return melt(
    0.9,
    melt(
      2.4,
      egg([21.5, 8.4, 0], 5, 4.3, 3.7),
      egg([27, 7.8, 0], 6.4, 4.5, 4.3),
      egg([32.4, 8.4, 0], 4.2, 4, 3.4),
      limb([19, 8.6, 0], [RUMP.out - 1.4, RUMP.high, 0], 2.7, RUMP.thick - 0.15),
      ...neck.slice(1).map(([to, thick], i) => limb(neck[i][0], to, neck[i][1], thick)),
    ),
    egg([35, 25.2, 0], 2.8, 2.05, 1.95),
    limb([34, 24.8, 0], [31, 24, 0], 1.6, 1.35),
    ...[22, 32.5].map((x) => mirror(melt(0.8, limb([x, 7, 2.3], [x + 0.2, 3.6, 2.7], 2, 1.45), limb([x + 0.2, 3.6, 2.7], [x, 0.5, 2.7], 1.35, 1.5)))),
  )
}

/** Stripes on top, light below, and darker in creases. */
function paint(shape: BufferGeometry, colors: Colors): BufferGeometry {
  const [p, n, shade] = ['position', 'normal', 'shade'].map((name) => shape.getAttribute(name))
  const [skin, stripe, belly] = [colors.skin, colors.stripe, colors.belly].map((color) => new Color(color))
  const all = Array.from({ length: p.count }, (_, i) => {
    const [x, y] = [p.getX(i), p.getY(i)]
    // The neck stands up, so nothing on it faces the sky.
    const up = n.getY(i) + (y > 12 ? 0.5 : 0.1)
    const below = y > 3.4 && y < 12 ? Math.max(0, Math.min(1, -n.getY(i) * 2.2)) : 0
    return skin.clone().lerp(stripe, stripes(x + y * 0.6, up)).lerp(belly, below).multiplyScalar(0.5 + 0.5 * shade.getX(i)).toArray()
  })
  return shape.deleteAttribute('shade').setAttribute('color', new BufferAttribute(new Float32Array(all.flat()), 3))
}

/** Eyes, nostrils and toenails. */
function details(full: boolean): BufferGeometry[] {
  const ball = (color: string, size: number, [x, y, z]: Point, flat = 1) => tint(new SphereGeometry(size, full ? 14 : 7, full ? 10 : 5).scale(1, 1, flat).translate(x, y, z), color)
  return [-1, 1].flatMap((side) => [
    ball('#fffbea', 0.86, [33.9, 26.1, side * 1.5], 0.65),
    ball('#1d1a1c', 0.52, [33.6, 26.15, side * 1.88], 0.6),
    ball('#24303f', 0.24, [30, 25, side * 0.62]),
    ...[22.2, 32.7].flatMap((x) => [-0.85, 0, 0.85].map((turn) => ball('#efe6cf', 0.42, [x - Math.cos(turn) * 1.45, 0.35, side * 2.7 + Math.sin(turn) * 1.45]))),
  ])
}

/** A dark dent with cracks around it, that gets thinner towards its edges. */
function paintCracks(c: CanvasRenderingContext2D): void {
  const random = dice(8)
  c.scale(c.canvas.width / 256, c.canvas.width / 256)
  const spot = c.createRadialGradient(128, 128, 20, 128, 128, 126)
  for (const [at, strength] of [[0, 0.85], [0.6, 0.7], [1, 0]]) spot.addColorStop(at, `rgba(84, 46, 22, ${strength})`)
  c.fillStyle = spot
  c.fillRect(0, 0, 256, 256)
  c.strokeStyle = 'rgba(48, 25, 12, 0.95)'
  c.lineCap = 'round'
  for (let i = 0; i < 22; i++) {
    const up = i % 2 ? 1 : -1
    let [x, y] = [18 + (i / 21) * 220, 128 + up * 14]
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 4; k++) c.lineTo((x += (random() - 0.5) * 16), (y += up * (8 + random() * 18)))
    c.lineWidth = 2.5 + random() * 3.5
    c.stroke()
  }
}
