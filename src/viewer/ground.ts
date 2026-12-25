import { CanvasTexture, SRGBColorSpace } from 'three'
import { dice } from '../world/random'

const SIZE = 1024
/** Where the track's edge and the middle of the wheel marks are, from the center. */
export const TRACK = 1.5
const MARKS = 0.92

/** The island from above: grass at both sides, and a dirt track with tire marks along x. */
export function groundTexture(radius: number): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')!
  c.scale(1, SIZE / (radius * 2))
  c.translate(0, radius)
  const stripe = (color: string, from: number, to: number) => {
    c.fillStyle = color
    c.fillRect(0, from, SIZE, to - from)
  }
  stripe('#6fa436', -radius, radius)
  stripe('#bd8650', -TRACK, TRACK)
  addSpecks(c, radius)
  for (const side of [-1, 1]) addMarks(c, MARKS * side)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function addSpecks(c: CanvasRenderingContext2D, radius: number): void {
  const random = dice(9)
  const spread = (count: number, from: number, to: number, colors: string[]) => {
    for (let i = 0; i < count; i++) {
      c.fillStyle = colors[Math.floor(random() * colors.length)]
      c.globalAlpha = 0.12 + random() * 0.25
      c.beginPath()
      c.ellipse(random() * SIZE, from + random() * (to - from), 1 + random() * 14, 0.005 + random() * 0.045, 0, 0, 7)
      c.fill()
    }
  }
  const greens = ['#8cc04a', '#558a2a', '#a4cf5c']
  spread(1500, -TRACK, TRACK, ['#d9a56a', '#a06d3c', '#8b5c33', '#e2b67d'])
  spread(900, -radius, -TRACK - 0.05, greens)
  spread(900, TRACK + 0.05, radius, greens)
}

function addMarks(c: CanvasRenderingContext2D, z: number): void {
  c.globalAlpha = 0.3
  c.fillStyle = '#6d4526'
  c.fillRect(0, z - 0.17, SIZE, 0.34)
  for (let x = 0; x < SIZE; x += 15) c.fillRect(x, z - 0.15, 7, 0.3)
}
