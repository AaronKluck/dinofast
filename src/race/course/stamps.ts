import type { CanvasTexture } from 'three'
import { dice } from '../../world/random'
import { paintPicture } from './textures'

type Pen = CanvasRenderingContext2D
type Random = () => number

/** Paints in a square from -1 to 1 each way. Forward along the road is to the right. White parts take on any color later. */
type Paint = (c: Pen, random: Random) => void

const spot = (c: Pen, x: number, y: number, long: number, wide: number, turn = 0) => {
  c.beginPath()
  c.ellipse(x, y, long, wide, turn, 0, 7)
  c.fill()
}

const line = (c: Pen, points: [number, number][]) => {
  c.beginPath()
  points.forEach(([x, y]) => c.lineTo(x, y))
  c.stroke()
}

/** Many thin scratches that start and stop at different places. */
const skid: Paint = (c, random) => {
  for (let i = 0; i < 46; i++) {
    const [y, from, to] = [(random() - 0.5) * 1.5, -0.95 + random() ** 2 * 0.8, 0.95 - random() ** 2 * 0.8]
    c.globalAlpha = 0.15 + random() * 0.4
    c.fillRect(from, y, to - from, 0.03 + random() * 0.09)
  }
}

/** The zigzag that big tires leave in soft ground. */
const tread: Paint = (c) => {
  c.lineWidth = 0.07
  c.globalAlpha = 0.75
  for (let x = -0.9; x < 0.8; x += 0.16) line(c, [[x, -0.7], [x + 0.13, -0.08]]), line(c, [[x + 0.06, 0.7], [x + 0.19, 0.08]])
}

/** Somebody went around and around. */
const donut: Paint = (c, random) => {
  for (let i = 0; i < 26; i++) {
    const [r, from] = [i % 2 ? 0.78 + random() * 0.13 : 0.42 + random() * 0.12, random() * 6]
    c.globalAlpha = 0.15 + random() * 0.3
    c.lineWidth = 0.02 + random() * 0.04
    c.beginPath()
    c.arc((random() - 0.5) * 0.06, (random() - 0.5) * 0.06, r, from, from + 2 + random() * 3)
    c.stroke()
  }
}

/** Three toes with claws, such as from a T. rex. */
const claw: Paint = (c) => {
  spot(c, -0.35, 0, 0.36, 0.3)
  for (const turn of [-0.62, 0, 0.62]) {
    const [x, y] = [Math.cos(turn), Math.sin(turn)]
    spot(c, -0.3 + x * 0.6, y * 0.62, 0.42, 0.15, turn)
    c.beginPath()
    c.moveTo(-0.3 + x * 0.98 - y * 0.09, y * 1.0 + x * 0.09)
    c.lineTo(-0.3 + x * 1.27, y * 1.27)
    c.lineTo(-0.3 + x * 0.98 + y * 0.09, y * 1.0 - x * 0.09)
    c.fill()
  }
}

/** A big round foot with stubby toes, such as from a long-necked dinosaur. */
const round: Paint = (c) => {
  spot(c, -0.1, 0, 0.72, 0.68)
  for (const turn of [-0.95, -0.48, 0, 0.48, 0.95]) spot(c, -0.1 + Math.cos(turn) * 0.8, Math.sin(turn) * 0.76, 0.18, 0.14, turn)
}

/** Two toes, because the third one with the big claw stays up. */
const raptor: Paint = (c) => {
  spot(c, -0.45, 0, 0.26, 0.2)
  spot(c, 0.15, -0.24, 0.55, 0.14, -0.28)
  spot(c, 0.15, 0.24, 0.55, 0.14, 0.28)
  spot(c, -0.3, 0.42, 0.1, 0.08)
}

const leaves: Paint = (c, random) => {
  for (let i = 0; i < 17; i++) {
    const [x, y, turn, size] = [(random() - 0.5) * 1.6, (random() - 0.5) * 1.6, random() * 6, 0.1 + random() * 0.12]
    const light = 150 + random() * 105
    c.fillStyle = `rgb(${light}, ${light}, ${light})`
    spot(c, x, y, size, size * 0.42, turn)
  }
}

/** A soft place without a clear edge. */
const blotch: Paint = (c, random) => {
  for (let i = 0; i < 60; i++) {
    const [r, turn] = [random() * 0.62, random() * 7]
    c.globalAlpha = 0.12
    spot(c, Math.cos(turn) * r, Math.sin(turn) * r, 0.12 + random() * 0.2, 0.1 + random() * 0.18, turn)
  }
}

const spatter: Paint = (c, random) => {
  for (let i = 0; i < 70; i++) {
    const [r, turn, size] = [random() ** 1.4 * 0.9, random() * 7, 0.015 + random() ** 3 * 0.12]
    c.globalAlpha = 0.5 + random() * 0.5
    spot(c, Math.cos(turn) * r, Math.sin(turn) * r, size, size * 0.8, turn)
  }
}

const sticks: Paint = (c, random) => {
  for (let i = 0; i < 5; i++) {
    const [x, y, turn] = [(random() - 0.5) * 0.7, (random() - 0.5) * 1.1, (random() - 0.5) * 1.6]
    const at = (along: number, up: number): [number, number] => [x + Math.cos(turn) * along - Math.sin(turn) * up, y + Math.sin(turn) * along + Math.cos(turn) * up]
    c.lineWidth = 0.045 + random() * 0.03
    line(c, [at(-0.5, 0), at(-0.1, 0.03), at(0.45, -0.02)])
    c.lineWidth *= 0.6
    line(c, [at(-0.1, 0.03), at(0.15, 0.2)])
  }
}

const pebbles: Paint = (c, random) => {
  for (let i = 0; i < 20; i++) {
    const [x, y, turn, size] = [(random() - 0.5) * 1.6, (random() - 0.5) * 1.6, random() * 6, 0.05 + random() * 0.13]
    const light = 120 + random() * 90
    c.fillStyle = 'rgba(0, 0, 0, 0.35)'
    spot(c, x + 0.02, y + 0.03, size * 1.1, size * 0.85, turn)
    c.fillStyle = `rgb(${light}, ${light}, ${light})`
    spot(c, x, y, size, size * 0.75, turn)
    c.fillStyle = 'rgba(255, 255, 255, 0.35)'
    spot(c, x - size * 0.2, y - size * 0.25, size * 0.45, size * 0.3, turn)
  }
}

/** The curled shell of an ammonite, in stone. */
const shell: Paint = (c) => {
  spot(c, 0, 0, 0.86, 0.82)
  c.strokeStyle = 'rgba(0, 0, 0, 0.6)'
  c.lineWidth = 0.05
  line(c, Array.from({ length: 90 }, (_, i) => [Math.cos(i * 0.2) * (0.05 + i * 0.0088), Math.sin(i * 0.2) * (0.05 + i * 0.0088)]))
  c.lineWidth = 0.025
  for (let i = 0; i < 26; i++) line(c, [[Math.cos(i * 0.242) * 0.56, Math.sin(i * 0.242) * 0.56], [Math.cos(i * 0.242 + 0.08) * 0.82, Math.sin(i * 0.242 + 0.08) * 0.78]])
}

/** A small skeleton: head, back, ribs and tail. */
const bones: Paint = (c) => {
  c.lineWidth = 0.07
  line(c, [[-0.92, 0.22], [-0.6, 0.05], [-0.2, -0.05], [0.25, -0.02], [0.5, 0.05]])
  c.lineWidth = 0.045
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) line(c, [[-0.38 + i * 0.1, -0.03], [-0.45 + i * 0.1, side * 0.2], [-0.4 + i * 0.1, side * (0.3 - Math.abs(i - 3) * 0.03)]])
  spot(c, 0.68, 0.08, 0.26, 0.16, 0.15)
  c.fillStyle = 'rgba(0, 0, 0, 0.8)'
  spot(c, 0.7, 0.02, 0.05, 0.045)
}

/** Blades of grass that grow over the edge of the road. They come in from the bottom. */
const fringe: Paint = (c, random) => {
  for (let i = 0; i < 90; i++) {
    const [x, tall, lean] = [-0.95 + random() * 1.9, 0.5 + random() * 1.1, (random() - 0.5) * 0.4]
    const light = 175 + random() * 80
    c.fillStyle = `rgb(${light}, ${light}, ${light})`
    c.beginPath()
    c.moveTo(x - 0.05, 1)
    c.lineTo(x + lean, 1 - tall * (1 - Math.abs(x) ** 4))
    c.lineTo(x + 0.05, 1)
    c.fill()
  }
}

/** Lines that the wind makes in sand and ash. */
const waves: Paint = (c, random) => {
  for (let y = -0.75; y < 0.8; y += 0.17) {
    const [from, to] = [-0.9 + Math.abs(y) * 0.5 + random() * 0.25, 0.9 - Math.abs(y) * 0.5 - random() * 0.25]
    c.lineWidth = 0.05 + random() * 0.04
    c.globalAlpha = 0.5 + random() * 0.3
    line(c, Array.from({ length: 24 }, (_, i) => [from + ((to - from) * i) / 23, y + Math.sin(i * 0.7 + y * 5) * 0.045]))
  }
}

/** A long crack with branches. */
const crack: Paint = (c, random) => {
  const grow = (x: number, y: number, turn: number, wide: number) => {
    for (let i = 0; i < 9 && Math.abs(x) < 0.9 && Math.abs(y) < 0.9; i++) {
      const next: [number, number] = [x + Math.cos(turn) * 0.2, y + Math.sin(turn) * 0.2]
      c.lineWidth = wide * (1 - i / 11)
      line(c, [[x, y], next])
      if (wide > 0.05 && random() < 0.5) grow(...next, turn + (random() < 0.5 ? 0.9 : -0.9), wide * 0.5)
      ;[x, y] = next
      turn += (random() - 0.5) * 1.1 - turn * 0.25
    }
  }
  c.lineCap = 'round'
  grow(-0.85, 0, 0, 0.09)
}

const STAMPS = { skid, tread, donut, claw, round, raptor, leaves, blotch, spatter, sticks, pebbles, shell, bones, fringe, waves, crack }
export type Stamp = keyof typeof STAMPS

const ACROSS = 4
const SIZE = 256
let sheet: CanvasTexture | undefined

/** One picture with all stamps in a grid, so that everything on the ground can be drawn at once. */
export function stampSheet(full: boolean): CanvasTexture {
  return (sheet ??= paintPicture(ACROSS * SIZE, ACROSS * SIZE, full ? 1 : 0.5, (c) => {
    Object.values(STAMPS).forEach((paint, i) => {
      c.save()
      c.translate(((i % ACROSS) + 0.5) * SIZE, (Math.floor(i / ACROSS) + 0.5) * SIZE)
      // A little room around it, so that neighbors do not show from far away.
      c.scale(SIZE * 0.46, SIZE * 0.46)
      c.beginPath()
      c.rect(-1, -1, 2, 2)
      c.clip()
      c.fillStyle = c.strokeStyle = '#ffffff'
      paint(c, dice(i + 3))
      c.restore()
    })
  }))
}

/** Where a stamp is in the sheet. `along` and `across` go from 0 to 1. */
export function onSheet(stamp: Stamp, along: number, across: number): [u: number, v: number] {
  const i = Object.keys(STAMPS).indexOf(stamp)
  const inside = (part: number) => 0.04 + part * 0.92
  return [((i % ACROSS) + inside(along)) / ACROSS, 1 - (Math.floor(i / ACROSS) + inside(across)) / ACROSS]
}
