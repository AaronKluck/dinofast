import { dice } from '../../world/random'

type Pen = CanvasRenderingContext2D
/** From the shade below to the sunny top. */
export type Greens = [shade: string, middle: string, sun: string]

/** Painted jungle plants. Each one is given its own seed, so that it can be painted twice in exactly the same way. */

/** A round crown of leaves, lit from above. */
export function paintCrown(c: Pen, x: number, y: number, r: number, greens: Greens, seed: number): void {
  const random = dice(seed)
  for (const [i, green] of greens.entries()) {
    c.fillStyle = green
    const count = [16, 34, 26][i]
    for (let n = 0; n < count; n++) {
      const [turn, out] = [random() * Math.PI * 2, Math.sqrt(random()) * [1, 0.88, 0.7][i]]
      const [px, py] = [x + Math.cos(turn) * out * r, y + Math.sin(turn) * out * r * 0.62 - i * r * 0.14]
      paintLeaf(c, px, py, r * (0.34 - i * 0.07) * (0.7 + random() * 0.6), random() * Math.PI)
    }
  }
}

/** A tall trunk that is wide at the bottom, with a lit side. */
export function paintTrunk(c: Pen, x: number, top: number, bottom: number, wide: number, bark: string, light: string): void {
  c.fillStyle = bark
  c.beginPath()
  c.moveTo(x - wide * 0.4, top)
  c.bezierCurveTo(x - wide * 0.4, bottom - wide * 3, x - wide * 0.6, bottom - wide, x - wide * 1.5, bottom)
  c.lineTo(x + wide * 1.5, bottom)
  c.bezierCurveTo(x + wide * 0.6, bottom - wide, x + wide * 0.4, bottom - wide * 3, x + wide * 0.4, top)
  c.fill()
  c.fillStyle = light
  c.fillRect(x + wide * 0.12, top, wide * 0.18, (bottom - top) * 0.86)
}

/** A bent palm with a crown of long feathery leaves. */
export function paintPalm(c: Pen, x: number, bottom: number, tall: number, bark: string, greens: Greens, seed: number): void {
  const random = dice(seed)
  const lean = (random() - 0.5) * tall * 0.4
  const [topX, topY] = [x + lean, bottom - tall]
  c.strokeStyle = bark
  c.lineWidth = tall * 0.055
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(x, bottom)
  c.quadraticCurveTo(x, bottom - tall * 0.6, topX, topY)
  c.stroke()
  for (let i = 0; i < 13; i++) {
    c.fillStyle = greens[i % 3]
    const turn = Math.PI * (1.12 - (i / 12) * 1.24)
    paintFrond(c, topX, topY, tall * (0.38 + random() * 0.12), turn + (random() - 0.5) * 0.2)
  }
}

/** Big banana-like leaves that all grow from one place. */
export function paintBroadLeaves(c: Pen, x: number, bottom: number, tall: number, greens: Greens, seed: number): void {
  const random = dice(seed)
  for (let i = 0; i < 9; i++) {
    const turn = -Math.PI / 2 + (random() - 0.5) * 2.1
    const long = tall * (0.65 + random() * 0.4)
    const [midX, midY] = [x + Math.cos(turn) * long * 0.55, bottom + Math.sin(turn) * long * 0.55]
    c.fillStyle = greens[i % 3]
    paintLeaf(c, midX, midY, long * 0.52, turn, 0.26)
    c.strokeStyle = greens[2]
    c.lineWidth = Math.max(1, long * 0.018)
    c.beginPath()
    c.moveTo(x, bottom)
    c.lineTo(x + Math.cos(turn) * long, bottom + Math.sin(turn) * long)
    c.stroke()
  }
}

/** A vine that hangs down, with small leaves. */
export function paintVine(c: Pen, x: number, top: number, long: number, green: string, seed: number): void {
  const random = dice(seed)
  const sway = (random() - 0.5) * long * 0.3
  c.strokeStyle = c.fillStyle = green
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(x, top)
  c.quadraticCurveTo(x + sway, top + long * 0.5, x + sway * 0.4, top + long)
  c.stroke()
  for (let t = 0.1; t < 1; t += 0.09) {
    const at = x + 2 * (1 - t) * t * sway + t * t * sway * 0.4
    paintLeaf(c, at + (random() - 0.5) * 8, top + long * t, 6, random() * 3)
  }
}

/** A pointed oval. `half` is half its length. */
function paintLeaf(c: Pen, x: number, y: number, half: number, turn: number, thin = 0.5): void {
  const [dx, dy] = [Math.cos(turn) * half, Math.sin(turn) * half]
  const [sx, sy] = [-dy * thin * 2, dx * thin * 2]
  c.beginPath()
  c.moveTo(x - dx, y - dy)
  c.quadraticCurveTo(x + sx, y + sy, x + dx, y + dy)
  c.quadraticCurveTo(x - sx, y - sy, x - dx, y - dy)
  c.fill()
}

/** A leaf that arches out and hangs down, with a ragged lower edge. */
function paintFrond(c: Pen, x: number, y: number, long: number, turn: number): void {
  const [endX, endY] = [x + Math.cos(turn) * long, y - Math.sin(turn) * long * 0.7 + long * 0.4]
  const [highX, highY] = [x + Math.cos(turn) * long * 0.55, y - Math.sin(turn) * long * 0.7 - long * 0.18]
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(highX, highY, endX, endY)
  for (let t = 0.9; t > 0; t -= 0.1) {
    const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * highX + t * t * endX
    const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * highY + t * t * endY
    c.lineTo(px, py + long * 0.05)
    c.lineTo(px + (endX - x) * 0.04, py + long * 0.24 * Math.sin(Math.PI * Math.min(1, t + 0.1)))
  }
  c.fill()
}
