import { CylinderGeometry, Mesh, MeshBasicMaterial, type CanvasTexture, type Color } from 'three'
import { dice } from '../../world/random'
import { paintBroadLeaves, paintCrown, paintPalm, paintTrunk, paintVine, type Greens } from './foliage'
import { paintPicture } from './textures'

/** How far away the picture stands, around this middle of the track. */
const AROUND = { radius: 250, x: 10, z: -60 }
/** The picture is this many units high, and goes around twice. */
const TALL = 98
const [WIDE, HIGH] = [4096, 512]

/** Rows of trees from far to near. Further away, they are paler and bluer. Sizes are in points of the picture. */
interface Row {
  /** How high the crowns are, and how much that changes. */
  top: number
  wave: number
  crown: number
  every: number
  greens: Greens
  bark: string
}
const ROWS: Row[] = [
  { top: 285, wave: 40, crown: 46, every: 34, greens: ['#6fae9b', '#82bda3', '#9dcfae'], bark: '#6a9c8b' },
  { top: 225, wave: 34, crown: 50, every: 40, greens: ['#3f8a6d', '#539d72', '#77b77d'], bark: '#48705c' },
  { top: 160, wave: 30, crown: 56, every: 48, greens: ['#1f6242', '#2f7d47', '#58a350'], bark: '#3c5240' },
]

let picture: CanvasTexture | undefined

/** Painted trees all around, for everything that is too far away to reach. All tracks share the picture, multiplied with a `color`. `tall` makes the trees lower, to see more of the sky. */
export function buildBackdrop(color: Color, tall: number, full: boolean): Mesh {
  picture ??= paintPicture(WIDE, HIGH, full ? 1 : 0.5, paintJungle)
  picture.repeat.set(2, 1)
  const wall = new CylinderGeometry(AROUND.radius, AROUND.radius, TALL, 48, 1, true).translate(AROUND.x, TALL / 2 - 3, AROUND.z)
  const mesh = new Mesh(wall, new MeshBasicMaterial({ color, map: picture, transparent: true, side: 1, fog: false, depthWrite: false }))
  // Behind everything else that is see-through, such as dust.
  mesh.renderOrder = -1
  mesh.scale.y = tall
  return mesh
}

function paintJungle(c: CanvasRenderingContext2D): void {
  ROWS.forEach((row, i) => paintRow(c, row, dice(31 + i)))
  const random = dice(77)
  const leaves: Greens = ['#174f35', '#24703c', '#4a9444']
  for (let x = 0; x < WIDE; x += 30) {
    const [tall, seed] = [60 + random() * 60, random() * 1e6]
    aroundEdge(x, (at) => paintBroadLeaves(c, at, HIGH - 6, tall, leaves, seed))
  }
}

function paintRow(c: CanvasRenderingContext2D, { top, wave, crown, every, greens, bark }: Row, random: () => number): void {
  c.fillStyle = greens[0]
  c.fillRect(0, HIGH - top + crown, WIDE, top)
  for (let x = 0; x < WIDE; x += every) {
    const y = HIGH - top - Math.sin((x / WIDE) * Math.PI * 6 + top) * wave * 0.6 - random() * wave
    const [size, seed, kind] = [crown * (0.8 + random() * 0.6), random() * 1e6, random()]
    aroundEdge(x, (at) => {
      if (kind > 0.82) return paintPalm(c, at, HIGH, HIGH - y + crown, bark, greens, seed)
      paintTrunk(c, at, y, HIGH, size * 0.13, bark, greens[0])
      paintCrown(c, at, y, size, greens, seed)
      if (kind < 0.4) paintVine(c, at + size * 0.5, y + size * 0.3, size * (1 + kind * 3), greens[1], seed)
    })
  }
}

/** Paints near one edge again at the other, so that the picture goes around without a seam. */
function aroundEdge(x: number, paint: (x: number) => void): void {
  for (const at of [x - WIDE, x, x + WIDE]) if (at > -200 && at < WIDE + 200) paint(at)
}
