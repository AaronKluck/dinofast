import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { dice } from '../../world/random'

/** Paints a square picture that can be repeated. */
export function paintTexture(size: number, paint: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

/** Paints a picture of any size with see-through parts. `detail` makes it smaller, for tablets. */
export function paintPicture(wide: number, high: number, detail: number, paint: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = wide * detail
  canvas.height = high * detail
  const c = canvas.getContext('2d')!
  c.scale(detail, detail)
  paint(c)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

/** The same picture, repeated a number of times each way. */
export function stretched(texture: CanvasTexture, across: number, down: number): CanvasTexture {
  const copy = texture.clone()
  copy.repeat.set(across, down)
  return copy
}

/** Soft spots that go on at the opposite edge, so that the picture repeats without a seam. */
export function speckle(c: CanvasRenderingContext2D, count: number, colors: string[], size: number): void {
  const random = dice(count)
  const wide = c.canvas.width
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [random() * wide, random() * wide, 1 + random() * size]
    c.fillStyle = colors[Math.floor(random() * colors.length)]
    c.globalAlpha = 0.1 + random() * 0.22
    for (const dx of [-wide, 0, wide]) {
      for (const dy of [-wide, 0, wide]) {
        c.beginPath()
        c.ellipse(x + dx, y + dy, r * 1.5, r, 0, 0, 7)
        c.fill()
      }
    }
  }
  c.globalAlpha = 1
}
