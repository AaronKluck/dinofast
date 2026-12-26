import { Color, Mesh, type CanvasTexture, type InstancedMesh, type Material } from 'three'
import { matte } from '../../world/light'
import { rock } from '../../world/plants'
import { dice } from '../../world/random'
import { HALF, type Stream } from '../stream'
import { WALL, type Track } from '../track'
import { vary } from './barriers'
import { copies } from './planting'
import { Flat } from './shape'
import { paintTexture } from './textures'

/** What a stream looks like at a place across it. The last number is how much of it shows. */
export type Across = [side: number, color: string, shows: number][]

/** The pool where a stream is widest is this much wider, and this long. */
const POOL = { wider: 1.5, long: 16 }
/** One picture on a stream is this long. */
const PICTURE = 11

/** Streams lie flat on the ground, and what floats on them moves by itself. `speed` is in pictures for each second, away from the pool. */
export function buildFlow({ paths }: Stream, across: Across, height: number, material: Material, floating: CanvasTexture, speed: number): Mesh {
  const flat = new Flat()
  for (const path of paths) addRibbon(flat, path, across, height)
  const mesh = new Mesh(flat.build(), Object.assign(material, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  mesh.onBeforeRender = () => {
    floating.offset.x = -((performance.now() / 1000) * speed) % 1
  }
  return mesh
}

function addRibbon(flat: Flat, path: Stream['paths'][number], across: Across, height: number): void {
  path.forEach(({ x, z }, i) => {
    const [from, to] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]]
    const long = Math.hypot(to.x - from.x, to.z - from.z)
    const right = { x: -(to.z - from.z) / long, z: (to.x - from.x) / long }
    const first = flat.corners
    across.forEach(([side, color, shows], k) => {
      const out = side * widening(i)
      flat.corner(x + right.x * out, height, z + right.z * out, i / PICTURE, k / (across.length - 1), [...new Color(color).toArray(), shows])
      if (i && k) flat.square(first - across.length + k - 1, first - across.length + k, first + k - 1, first + k)
    })
  })
}

/** Streams start as a round pool. */
function widening(distance: number): number {
  const part = distance / POOL.long
  return part < 1 ? Math.sqrt(1 - (1 - part) ** 2) * (1 + POOL.wider * Math.cos((part * Math.PI) / 2) ** 2) : 1
}

/** Long flat spots along a stream, which go on at the edge of the picture. */
export function paintFloating(count: number, [ground, spot]: [string, string], [thin, thick]: [number, number], long: number): CanvasTexture {
  const random = dice(count)
  return paintTexture(256, (c) => {
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = spot
    for (let i = 0; i < count; i++) {
      const [x, y, size, high] = [random() * 256, 72 + random() * 112, long * (0.3 + random()), thin + random() * (thick - thin)]
      c.globalAlpha = 0.25 + random() * 0.5
      for (const again of [-256, 0, 256]) {
        c.beginPath()
        c.ellipse(x + again, y, size, high, 0, 0, 7)
        c.fill()
      }
    }
  })
}

/** Stones along both banks, wherever there is no road. */
export function buildStones({ paths }: Stream, track: Track, color: string, full: boolean): InstancedMesh {
  const random = dice(31)
  const middle = paths.flat()
  const places = middle.flatMap(({ x, z }) => {
    const [turn, out] = [random() * 6, HALF + 0.7 + random() * 1.1]
    const spot = { x: x + Math.cos(turn) * out, z: z + Math.sin(turn) * out }
    const inStream = middle.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < HALF - 0.1)
    const { distance, away } = track.nearest(spot.x, spot.z)
    return inStream || away < WALL + 0.6 || away > 40 ? [] : [{ ...spot, distance, turn, size: 0.25 + random() * 0.6, color: vary(new Color(color), random) }]
  })
  const stones = copies({ shape: rock(1.6, random), material: matte(full, '#ffffff') }, places)
  stones.receiveShadow = true
  return stones
}
