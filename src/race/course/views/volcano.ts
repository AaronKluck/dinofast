import { fade, fillShape, HIGH, paintBend, paintCloud, paintCone, paintOval, paintRidge, spread, type Pen } from './brush'

/** Smoking volcanoes with lava running down, behind black rocks and burnt trees. */
export function paintVolcano(c: Pen): void {
  spread(7, 380, (x, random) => paintCloud(c, x, 60 + random() * 110, 80 + random() * 90, 'rgba(94, 62, 84, 0.45)', random))
  paintRidge(c, { top: 215, wave: 46, color: '#94596a', foot: '#d98a63', seed: 19, sharp: true })
  spread(41, 1024, (x, random) => paintErupting(c, x, 270 + random() * 110, random), 560)
  paintRidge(c, { top: 125, wave: 36, color: '#4c3444', foot: '#7c4a49', seed: 23, sharp: true })
  spread(43, 120, (x, random) => paintBurntTree(c, x, 120 + random() * 80, random))
  paintRidge(c, { top: 58, wave: 24, color: '#2a2029', foot: '#4a3638', seed: 27, sharp: true })
  spread(45, 85, (x, random) => paintSpike(c, x, 60 + random() * 70, random))
}

function paintErupting(c: Pen, x: number, tall: number, random: () => number): void {
  const [wide, top] = [tall * (1.1 + random() * 0.3), HIGH - tall]
  for (let i = 9; i >= 0; i--) paintCloud(c, x + i * 13, top - i * 15, 22 + i * 9, `rgb(${126 - i * 5}, ${78 - i * 2}, ${80 + i})`, random)
  paintOval(c, x, top, 74, 48, 'rgba(255, 150, 60, 0.35)')
  paintCone(c, x, tall, wide, 34, fade(c, top, HIGH, '#54343f', '#8d5553'))
  paintOval(c, x, top + 4, 32, 9, '#ffb347')
  for (const side of [-0.62, 0.05, 0.7]) paintStream(c, x + side * 24, top + 6, tall * (0.35 + random() * 0.35), side * tall * 0.34)
}

/** Lava that runs down and to one side, brightest in the middle. */
function paintStream(c: Pen, x: number, y: number, long: number, side: number): void {
  for (const [wide, color] of [[13, 'rgba(255, 90, 30, 0.35)'], [7, '#ff6a24'], [3, '#ffd067']] as const) {
    c.strokeStyle = color
    paintBend(c, wide, [x, y], [x + side * 0.25, y + long * 0.6], [x + side, y + long])
  }
}

/** A bare black trunk with a few crooked branches. */
function paintBurntTree(c: Pen, x: number, tall: number, random: () => number): void {
  c.strokeStyle = '#2b1f28'
  const lean = (random() - 0.5) * tall * 0.3
  paintBend(c, 9, [x, HIGH], [x, HIGH - tall * 0.5], [x + lean, HIGH - tall])
  for (let up = 0.45; up < 0.95; up += 0.13) {
    const [side, long] = [random() < 0.5 ? -1 : 1, tall * (0.18 + random() * 0.2)]
    const [fromX, fromY] = [x + lean * up * up, HIGH - tall * up]
    paintBend(c, 4, [fromX, fromY], [fromX + side * long * 0.7, fromY], [fromX + side * long, fromY - long * 0.8])
  }
}

/** A pointed rock with one side in the glow of the lava. */
function paintSpike(c: Pen, x: number, tall: number, random: () => number): void {
  const [wide, tip] = [tall * (0.3 + random() * 0.2), x + (random() - 0.5) * 20]
  c.fillStyle = '#211a22'
  fillShape(c, [[x - wide, HIGH], [tip, HIGH - tall], [x + wide, HIGH]])
  c.fillStyle = '#7a3a2c'
  fillShape(c, [[x + wide * 0.35, HIGH], [tip, HIGH - tall], [x + wide, HIGH]])
}
