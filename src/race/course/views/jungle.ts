import { fade, HIGH, paintBend, paintCloud, paintCone, paintRidge, spread, type Pen } from './brush'
import { paintUndergrowth, paintWoods } from './woods'

/** Thick jungle below misty mountains. Further away, the trees are paler and bluer. */
export function paintJungle(c: Pen): void {
  spread(4, 420, (x, random) => paintCloud(c, x, 60 + random() * 70, 60 + random() * 60, 'rgba(255, 255, 255, 0.75)', random))
  spread(9, 2048, (x) => paintCone(c, x, 440, 560, 30, fade(c, 70, HIGH, '#6796ae', '#b5dcd2')), 560)
  paintRidge(c, { top: 290, wave: 36, color: '#83b5b4', foot: '#c4e6d2', seed: 3, sharp: true })
  spread(12, 700, (x, random) => paintFlyer(c, x, 90 + random() * 70, 12 + random() * 8))
  paintWoods(c, { top: 225, wave: 36, crown: 42, every: 32, palms: 0.08, greens: ['#6fae9b', '#82bda3', '#9dcfae'], bark: '#6a9c8b' })
  paintWoods(c, { top: 180, wave: 30, crown: 50, every: 40, greens: ['#3f8a6d', '#539d72', '#77b77d'], bark: '#48705c' })
  paintWoods(c, { top: 135, wave: 26, crown: 56, every: 48, greens: ['#1f6242', '#2f7d47', '#58a350'], bark: '#3c5240' })
  paintUndergrowth(c, ['#174f35', '#24703c', '#4a9444'])
}

/** A Pteranodon far away. */
function paintFlyer(c: Pen, x: number, y: number, size: number): void {
  c.strokeStyle = '#3f6470'
  for (const side of [-1, 1]) paintBend(c, size * 0.18, [x, y], [x + side * size * 0.7, y - size * 0.8], [x + side * size * 1.7, y])
  paintBend(c, size * 0.24, [x - size * 0.3, y + size * 0.1], [x, y], [x + size * 0.5, y - size * 0.15])
}
