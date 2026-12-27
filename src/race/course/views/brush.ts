import { dice } from '../../../world/random'

export type Pen = CanvasRenderingContext2D
type Point = [x: number, y: number]

/** The size of a view in points. Its left edge has to go on at its right edge, because it stands all around the track. */
export const [WIDE, HIGH] = [4096, 512]

/** Paints something about `every` so many points. What crosses one edge comes in again at the other, so it can be up to `reach` points wide each way. */
export function spread(seed: number, every: number, paint: (x: number, random: () => number) => void, reach = 200): void {
  const random = dice(seed)
  const count = Math.round(WIDE / every)
  for (let i = 0; i < count; i++) {
    const [x, own] = [((i + random() * 0.6) / count) * WIDE, random() * 1e6]
    for (const at of [x - WIDE, x, x + WIDE]) if (at > -reach && at < WIDE + reach) paint(at, dice(own))
  }
}

/** Hills or mountains in a row, about `top` points high and up to `wave` more or less. They fade into `foot` below. `sharp` ones have peaks. */
export function paintRidge(c: Pen, { top, wave, color, foot, seed, sharp }: { top: number; wave: number; color: string; foot: string; seed: number; sharp?: boolean }): void {
  const random = dice(seed)
  // Whole numbers of waves fit without a seam.
  const waves = [3, 7, 13, 29, 61].map((count) => ({ count, shift: random() * 7, size: 1.4 / count ** 0.6 }))
  const bump = (turn: number) => (sharp ? 1 - 2 * Math.abs(Math.sin(turn / 2)) : Math.sin(turn))
  const height = (x: number) => top + wave * waves.reduce((sum, { count, shift, size }) => sum + size * bump((x / WIDE) * Math.PI * 2 * count + shift), 0)
  const outline = Array.from({ length: WIDE / 8 + 1 }, (_, i): Point => [i * 8, HIGH - height(i * 8)])
  c.fillStyle = fade(c, HIGH - top - wave, HIGH, color, foot)
  fillShape(c, [[0, HIGH], ...outline, [WIDE, HIGH]])
}

/** A heap of soft balls with a flat bottom. */
export function paintCloud(c: Pen, x: number, y: number, size: number, color: string, random: () => number): void {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 9; i++) {
    const [out, r] = [(i / 8 - 0.5) * 2, size * (0.16 + random() * 0.12)]
    const tall = r * (1.5 - Math.abs(out))
    c.moveTo(x + out * size, y)
    c.ellipse(x + out * size, y - tall * 0.6, r * 1.3, tall, 0, 0, 7)
  }
  c.fill()
}

/** A mountain with a flat top that gets steeper on its way up. */
export function paintCone(c: Pen, x: number, tall: number, wide: number, crater: number, look: string | CanvasGradient): void {
  const top = HIGH - tall
  c.fillStyle = look
  c.beginPath()
  c.moveTo(x - wide, HIGH)
  c.quadraticCurveTo(x - wide * 0.3, HIGH - tall * 0.3, x - crater, top)
  c.quadraticCurveTo(x, top + crater * 0.5, x + crater, top)
  c.quadraticCurveTo(x + wide * 0.3, HIGH - tall * 0.3, x + wide, HIGH)
  c.fill()
}

export function paintOval(c: Pen, x: number, y: number, wide: number, high: number, color: string): void {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, wide, high, 0, 0, 7)
  c.fill()
}

/** A line with round ends through one bend. */
export function paintBend(c: Pen, wide: number, from: Point, bend: Point, to: Point): void {
  c.lineWidth = wide
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(...from)
  c.quadraticCurveTo(...bend, ...to)
  c.stroke()
}

export function fillShape(c: Pen, points: Point[]): void {
  c.beginPath()
  for (const point of points) c.lineTo(...point)
  c.fill()
}

/** From one color down to another. */
export function fade(c: Pen, top: number, bottom: number, high: string, low: string): CanvasGradient {
  const colors = c.createLinearGradient(0, top, 0, bottom)
  colors.addColorStop(0, high)
  colors.addColorStop(1, low)
  return colors
}
