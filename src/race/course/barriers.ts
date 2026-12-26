import { CylinderGeometry, type BufferGeometry, type Color } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { noise } from '../../world/noise'
import { WALL, type Track } from '../track'
import type { Planted } from './planting'

/** Where the row along the road is made of logs instead of bushes. */
const logsAt = (side: number) => {
  const map = noise(17 + side, 34)
  return (distance: number) => map(distance, 0) > 0.66
}

/** Two rows of bushes along the road, which stop the cars. They grow taller in some places, and leave out where the logs are. */
export function bushes(track: Track, random: () => number, color: Color, full: boolean): Planted[] {
  const tall = noise(23, 21)
  // Fewer and bigger ones are quicker to draw.
  const [apart, least] = full ? [2.6, 0.6] : [3.2, 0.72]
  return row(track, apart, (distance, side) => !logsAt(side)(distance)).map(({ distance, side }) => {
    const { x, z } = track.beside(distance, (WALL + 1 + random() * 0.6) * side)
    const size = least + tall(distance, side * 90) * 0.75 + random() * 0.35
    return { distance, x, z, turn: random() * 6, size, color: vary(color, random) }
  })
}

export function logs(track: Track, random: () => number, color: Color): Planted[] {
  return row(track, 3.4, (distance, side) => logsAt(side)(distance)).map(({ distance, side }) => {
    const { x, z, angle } = track.beside(distance, (WALL + 0.7) * side)
    return { distance, x, z, turn: angle + (random() - 0.5) * 0.16, size: 0.92 + random() * 0.16, color: vary(color, random) }
  })
}

/** Two logs, and a third one on top. */
export const logPile = (): BufferGeometry =>
  mergeGeometries([[0.4, -0.42], [0.4, 0.42], [1.08, 0]].map(([y, z]) => new CylinderGeometry(0.4, 0.44, 3.5, 7).rotateZ(Math.PI / 2).translate(0, y, z)))

/** A bit lighter or darker, so that no two next to each other are the same. */
export const vary = (color: Color, random: () => number): Color => color.clone().multiplyScalar(0.74 + random() * 0.5)

function row(track: Track, apart: number, here: (distance: number, side: number) => boolean): { distance: number; side: number }[] {
  const count = Math.floor(track.length / apart)
  const places = Array.from({ length: count }, (_, i) => (i / count) * track.length)
  return [-1, 1].flatMap((side) => places.filter((distance) => here(distance, side)).map((distance) => ({ distance, side })))
}
