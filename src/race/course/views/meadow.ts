import { paintCrown, type Greens } from '../foliage'
import { fade, fillShape, HIGH, paintBend, paintCloud, paintOval, paintRidge, spread, type Pen } from './brush'

const DRY: Greens = ['#6f7a34', '#8f9a3f', '#b9b954']

/** Wide golden plains with flat trees, table mountains, and herds of giants. */
export function paintMeadow(c: Pen): void {
  spread(6, 300, (x, random) => paintCloud(c, x, 70 + random() * 120, 60 + random() * 90, 'rgba(255, 255, 255, 0.85)', random))
  spread(31, 520, (x, random) => paintTable(c, x, 190 + random() * 120, 110 + random() * 120, random), 330)
  paintRidge(c, { top: 150, wave: 22, color: '#c9a765', foot: '#e6d08d', seed: 12 })
  spread(33, 90, (x, random) => paintAcacia(c, x, 165 + random() * 25, 36, ['#93924f', '#a9a65c', '#c5bf74'], '#8d7549', random))
  paintRidge(c, { top: 108, wave: 16, color: '#cfa84f', foot: '#dcc06a', seed: 14 })
  spread(35, 560, (x, random) => paintGiant(c, x, 100 + random() * 20, 62 + random() * 34, random() < 0.5 ? -1 : 1), 260)
  spread(36, 230, (x, random) => paintAcacia(c, x, 180 + random() * 90, 76, DRY, '#6b4c2e', random))
  paintRidge(c, { top: 58, wave: 9, color: '#b9973f', foot: '#a9a765', seed: 15 })
  spread(37, 9, (x, random) => paintGrass(c, x, 50 + random() * 40, random))
}

/** A mountain with a flat top and stripes. */
function paintTable(c: Pen, x: number, tall: number, wide: number, random: () => number): void {
  const at = (up: number, side: number): [number, number] => [x + side * wide * (up > 0.55 ? 1.02 - up * 0.1 : 1.45 - up * 0.88), HIGH - tall * up]
  const stripe = (from: number, to: number, look: string | CanvasGradient) => {
    c.fillStyle = look
    fillShape(c, [at(from, -1), at(to, -1), at(to, 1), at(from, 1)])
  }
  stripe(0, 0.56, fade(c, HIGH - tall * 0.56, HIGH, '#d59a68', '#e8cf95'))
  stripe(0.56, 1, '#c97f55')
  for (let up = 0.6; up < 0.95; up += 0.09 + random() * 0.05) stripe(up, up + 0.035, '#dda071')
  stripe(0.97, 1, '#e5b57f')
}

/** A tree with a forked trunk and a flat crown like an umbrella. */
function paintAcacia(c: Pen, x: number, tall: number, crown: number, greens: Greens, bark: string, random: () => number): void {
  const top = HIGH - tall
  c.strokeStyle = bark
  paintBend(c, crown * 0.13, [x, HIGH], [x, top + tall * 0.4], [x, top + tall * 0.36])
  for (const side of [-0.75, -0.3, 0.35, 0.8]) paintBend(c, crown * 0.07, [x, top + tall * 0.38], [x + side * crown * 0.3, top + tall * 0.2], [x + side * crown, top])
  for (const [side, up, size] of [[-0.62, 0, 0.62], [0.62, 0.02, 0.62], [0, 0.16, 0.8]]) {
    c.save()
    c.translate(x + side * crown, top - up * crown)
    c.scale(1, 0.5)
    paintCrown(c, 0, 0, size * crown, greens, random() * 1e6)
    c.restore()
  }
}

/** A long-necked dinosaur that looks to one side. */
function paintGiant(c: Pen, x: number, ground: number, size: number, side: number): void {
  const at = (right: number, up: number): [number, number] => [x + right * side * size, HIGH - ground - up * size]
  c.strokeStyle = '#7f6a58'
  for (const right of [-0.42, -0.2, 0.22, 0.42]) paintBend(c, size * 0.17, at(right, 0.6), at(right, 0.3), at(right, -0.15))
  paintOval(c, ...at(0, 0.75), size * 0.66, size * 0.34, '#7f6a58')
  paintBend(c, size * 0.2, at(0.45, 0.85), at(0.95, 1.05), at(1.05, 1.75))
  paintBend(c, size * 0.17, at(1.05, 1.78), at(1.15, 1.82), at(1.3, 1.74))
  paintBend(c, size * 0.2, at(-0.45, 0.8), at(-0.9, 0.8), at(-1.05, 0.6))
  paintBend(c, size * 0.09, at(-0.9, 0.7), at(-1.3, 0.35), at(-1.8, 0.45))
}

function paintGrass(c: Pen, x: number, tall: number, random: () => number): void {
  c.strokeStyle = ['#a88a35', '#c9ab4c', '#dfc668'][Math.floor(random() * 3)]
  const lean = (random() - 0.5) * tall * 0.7
  paintBend(c, 3, [x, HIGH], [x, HIGH - tall * 0.6], [x + lean, HIGH - tall])
}
