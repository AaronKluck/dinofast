import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Axle } from '../racers/racer'
import { textureOf } from './picture'

const SIZE = 256
/** Pixels for each unit of length. */
const SCALE = 40

/** The light version's shadow for a racer: soft dark patches, painted once. Lay it on the ground below. */
export function softShadow(axles: Axle[]): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')!
  patch(c, -0.2, 0, 2.0, 0.95, 0.34)
  for (const { x, z, r, w } of axles) {
    for (const side of [-1, 1]) patch(c, x, z * side, r * 1.2, w * 0.95, 0.5)
  }
  const look = { map: textureOf(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }
  const mesh = new Mesh(new PlaneGeometry(SIZE / SCALE, SIZE / SCALE).rotateX(-Math.PI / 2), new MeshBasicMaterial(look))
  mesh.position.y = 0.006
  return mesh
}

function patch(c: CanvasRenderingContext2D, x: number, z: number, long: number, wide: number, dark: number): void {
  c.save()
  c.translate(SIZE / 2 + x * SCALE, SIZE / 2 + z * SCALE)
  c.scale(long * SCALE, wide * SCALE)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  for (const [at, amount] of [[0, 1], [0.45, 0.75], [1, 0]]) fade.addColorStop(at, `rgba(20,12,16,${dark * amount})`)
  c.fillStyle = fade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
