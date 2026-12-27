import { paintCrown, type Greens } from '../foliage'
import { fade, HIGH, paintCloud, paintRidge, spread, type Pen } from './brush'
import { paintUndergrowth, paintWoods } from './woods'

const MOSS: Greens = ['#3f8f7c', '#5cab86', '#8ccb95']

/** Steep rocks with waterfalls, behind palms. */
export function paintRiver(c: Pen): void {
  spread(5, 330, (x, random) => paintCloud(c, x, 50 + random() * 90, 60 + random() * 80, 'rgba(255, 255, 255, 0.7)', random))
  paintRidge(c, { top: 270, wave: 34, color: '#9cc9d0', foot: '#d5efe9', seed: 8 })
  spread(21, 250, (x, random) => paintRock(c, x, 290 + random() * 110, 55 + random() * 40, ['#86b3bb', '#c9e8e4'], random))
  spread(22, 340, (x, random) => {
    const [tall, wide] = [250 + random() * 130, 85 + random() * 50]
    paintRock(c, x, tall, wide, ['#5f8f96', '#a5d2cd'], random)
    paintWaterfall(c, x + (random() - 0.5) * wide * 0.5, tall - 26, wide * (0.22 + random() * 0.12), random)
  })
  paintWoods(c, { top: 145, wave: 26, crown: 38, every: 34, greens: ['#3b8f86', '#4fa58c', '#7cc49a'], bark: '#4b7f78', palms: 0.4 })
  paintWoods(c, { top: 95, wave: 22, crown: 44, every: 46, greens: ['#1b6455', '#2a8058', '#55a866'], bark: '#3a5a52', palms: 0.45 })
  paintUndergrowth(c, ['#14513f', '#1f7350', '#46a064'], 50)
}

/** A steep rock with a round top, lit from one side, with trees on it. */
function paintRock(c: Pen, x: number, tall: number, wide: number, [high, low]: [string, string], random: () => number): void {
  const top = HIGH - tall
  fillDome(c, x, tall, wide, -1, fade(c, top, HIGH, high, low))
  fillDome(c, x, tall, wide, 0.15, 'rgba(255, 255, 255, 0.16)')
  for (const side of [-0.45, 0, 0.45]) paintCrown(c, x + side * wide, top + 14 + Math.abs(side) * 26, wide * 0.36, MOSS, random() * 1e6)
}

/** The part of a round-topped shape from `from` to its right side. The left side is at -1. */
function fillDome(c: Pen, x: number, tall: number, wide: number, from: number, look: string | CanvasGradient): void {
  const top = HIGH - tall
  c.fillStyle = look
  c.beginPath()
  c.moveTo(x + from * wide * 1.15, HIGH)
  c.bezierCurveTo(x + from * wide, top + tall * 0.4, x + from * wide * 0.95, top, x + ((from + 1) / 2) * wide * 0.6, top)
  c.bezierCurveTo(x + wide * 0.95, top, x + wide, top + tall * 0.4, x + wide * 1.15, HIGH)
  c.fill()
}

/** White water that falls into its own mist. */
function paintWaterfall(c: Pen, x: number, tall: number, wide: number, random: () => number): void {
  c.fillStyle = '#d9f3f7'
  c.fillRect(x - wide / 2, HIGH - tall, wide, tall)
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#ffffff' : '#a4d8e6'
    c.fillRect(x + (random() - 0.5) * wide * 0.9, HIGH - tall + random() * tall * 0.5, 2 + random() * 3, tall * 0.5)
  }
  paintCloud(c, x, HIGH - 130, wide * 1.5, 'rgba(240, 252, 252, 0.6)', random)
}
