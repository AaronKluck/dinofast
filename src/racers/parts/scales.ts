import { RepeatWrapping, type Texture } from 'three'
import { textureOf } from '../../world/picture'

const SIZE = 512
const CELLS = 15

let made: Texture | undefined

/** A repeating picture of lizard scales: bright in the middle of each scale, dark in the gaps. */
export const scales = (): Texture => (made ??= draw())

function draw(): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')!
  const image = c.createImageData(SIZE, SIZE)
  for (let i = 0; i < SIZE * SIZE; i++) {
    const v = 255 * brightness(((i % SIZE) / SIZE) * CELLS, (Math.floor(i / SIZE) / SIZE) * CELLS)
    image.data.set([v, v, v, 255], i * 4)
  }
  c.putImageData(image, 0, 0)
  const texture = textureOf(c)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** A place halfway between the two nearest scale middles is in a gap. */
function brightness(x: number, y: number): number {
  const distances = []
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      distances.push(Math.hypot(i + 0.15 + 0.7 * random(i, j, 1) - x, j + 0.15 + 0.7 * random(i, j, 2) - y))
    }
  }
  const [first, second] = distances.sort((a, b) => a - b)
  return Math.min(1, (second - first) * 2.4) ** 0.6
}

/** The same at opposite edges, so that the picture repeats without a seam. */
const random = (i: number, j: number, seed: number): number =>
  Math.abs(Math.sin(((i + CELLS) % CELLS) * 127.1 + ((j + CELLS) % CELLS) * 311.7 + seed * 74.7) * 43758.5453) % 1
