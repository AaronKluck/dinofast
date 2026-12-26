import { Color, type CanvasTexture } from 'three'
import type { Biome } from '../courses'
import { paintCells } from './cells'
import { paintTexture, speckle } from './textures'

type Paint = (c: CanvasRenderingContext2D) => void

/** What a course's road and land look like. Both pictures are 12 units wide. */
interface Surface {
  road: Paint
  land: Paint
  /** The two colors of the curbs. */
  curb: [string, string]
  /** The color of the haze far away, and of the dust behind the wheels. */
  haze: string
  dust: string
  /** The sky just above the trees and high up, and how the painted trees far away look. */
  sky: [low: string, high: string]
  trees: { color: Color; tall: number }
  /** What glows on the road and the land, on black. */
  glow?: Paint
}

const fill = (c: CanvasRenderingContext2D, color: string) => {
  c.fillStyle = color
  c.fillRect(0, 0, c.canvas.width, c.canvas.width)
}

/** Darker marks where wheels have been. */
function wheelMarks(c: CanvasRenderingContext2D, color: string): void {
  const unit = c.canvas.width / 512
  c.fillStyle = color
  for (const y of [150, 330]) {
    c.fillRect(0, y * unit, 512 * unit, 30 * unit)
    for (let x = 0; x < 512; x += 16) c.fillRect(x * unit, (y + 3) * unit, 8 * unit, 24 * unit)
  }
}

const dirt: Paint = (c) => {
  fill(c, '#bd8650')
  speckle(c, 600, ['#d9a56a', '#a06d3c', '#8b5c33', '#e2b67d'], 9)
  wheelMarks(c, 'rgba(109, 69, 38, 0.2)')
}

const grass: Paint = (c) => {
  fill(c, '#4f8a30')
  speckle(c, 700, ['#6fa93f', '#3c6f26', '#86b84a', '#457d2a'], 11)
}

/** Dark mud with flat round stones in it. */
const mud: Paint = (c) => {
  fill(c, '#6b4a33')
  speckle(c, 500, ['#7d5a3f', '#553826', '#8a6a4c', '#4b3325'], 12)
  wheelMarks(c, 'rgba(48, 30, 20, 0.3)')
  paintCells(c, 9, 4, ({ inside, away, luck }) => {
    const size = Math.min(0.2 + luck * 0.6, inside * 0.7)
    // Lighter in the middle, with a dark wet edge.
    const light = 96 + luck * 60 + 46 * Math.max(0, 1 - away / size)
    return [light, light + 5, light + 6, luck < 0.42 ? Math.max(0, Math.min(1, (size - away) * 14)) : 0]
  })
}

const wetGrass: Paint = (c) => {
  fill(c, '#3f7d45')
  speckle(c, 600, ['#2f6a3f', '#5a9a50', '#6f5a3c', '#2a5c3a', '#74ad5c'], 14)
}

/** Dry earth, cracked by the sun. */
const cracked = (across: number, colors: string[]): Paint => (c) => {
  fill(c, colors[0])
  speckle(c, 450, colors, 12)
  paintCells(c, across, 12, ({ inside, luck }) => (inside < 0.09 ? [128, 88, 46, 0.75] : [255, 236, 190, luck * 0.22]))
}

/** Black rock in big plates. */
const rock: Paint = (c) => {
  fill(c, '#4a4346')
  speckle(c, 500, ['#5c5355', '#38323a', '#6a5c59', '#2f2a31'], 10)
  paintCells(c, 5, 27, ({ inside, luck }) => (inside < 0.13 ? [26, 18, 20, 0.9] : [150, 128, 122, luck * 0.22]))
}

/** Glowing lines in some of the gaps between the plates. */
const embers: Paint = (c) => {
  fill(c, '#000000')
  paintCells(c, 5, 27, ({ inside, line }) => {
    const heat = line < 0.5 ? Math.max(0, 1 - inside / 0.12) : 0
    return [255 * heat ** 0.7, 120 * heat ** 1.6, 24 * heat ** 3, 1]
  })
}

export const SURFACES: Record<Biome, Surface> = {
  jungle: { road: dirt, land: grass, curb: ['#d5402b', '#f6efdf'], haze: '#4f8f68', dust: '#e3bd8a', sky: ['#a9e0e6', '#1f93c9'], trees: { color: new Color(1, 1, 1), tall: 1 } },
  river: { road: mud, land: wetGrass, curb: ['#2f86c9', '#f6efdf'], haze: '#4d9384', dust: '#8a6a4c', sky: ['#c4e8ea', '#4aa3c4'], trees: { color: new Color(0.75, 1, 1.1), tall: 0.9 } },
  meadow: { road: cracked(8, ['#d3a566', '#dfb67a', '#c59554', '#b98849']), land: cracked(5, ['#bf9f4c', '#cdb05c', '#ab8b3f', '#a0973f']), curb: ['#e08a2c', '#fbeecb'], haze: '#a9a765', dust: '#f0d79c', sky: ['#eef0cf', '#3f9fdc'], trees: { color: new Color(2.3, 1.15, 0.6), tall: 0.42 } },
  volcano: { road: rock, land: rock, curb: ['#26222a', '#ff7a2a'], haze: '#5b4641', dust: '#77696a', sky: ['#f2925a', '#5a4468'], trees: { color: new Color(1.5, 0.34, 0.42), tall: 0.5 }, glow: embers },
}

const painted = new Map<Paint, CanvasTexture>()

/** Paints each picture only once. On tablets, they are half as big. */
export function paintSurface(paint: Paint, full: boolean): CanvasTexture {
  const picture = painted.get(paint) ?? paintTexture(full ? 512 : 256, paint)
  painted.set(paint, picture)
  return picture
}
