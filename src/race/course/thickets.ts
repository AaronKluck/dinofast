import { DoubleSide, MeshBasicMaterial, PlaneGeometry, type CanvasTexture, type Color, type Object3D } from 'three'
import { dice } from '../../world/random'
import type { Course } from '../courses'
import { Giants } from '../giants'
import type { Track } from '../track'
import { vary } from './barriers'
import { FLORA } from './flora'
import { paintBroadLeaves, paintCrown, paintPalm, paintTrunk, paintVine, type Greens } from './foliage'
import { copies, type Planted } from './planting'
import { paintPicture } from './textures'

const [WIDE, HIGH] = [1024, 640]
/** Two rows of painted cards along the road. The far one fills the gaps in the near one. */
const ROWS = [{ away: 29, every: 13, size: 1 }, { away: 44, every: 17, size: 1.45 }]
/** How wide a card is. */
const WIDTH = 24
const GREENS: Greens = ['#174a2c', '#2b7536', '#58a23f']
const SUNNY: Greens = ['#22622f', '#3d8c3a', '#7dbb48']

let map: CanvasTexture | undefined

/** Painted walls of trees and leaves that hide how flat the land is. One flat card is much cheaper than real trees. */
export function buildThickets({ id, track, hazard }: Course, full: boolean): Object3D {
  map ??= paintPicture(WIDE, HIGH, full ? 1 : 0.5, paintThicket)
  const card = new PlaneGeometry(WIDTH, 15).translate(0, 7, 0)
  const shown = places(track, FLORA[id].walls).filter(({ x, z }) => !(hazard instanceof Giants && hazard.room(x, z) < WIDTH / 2))
  return copies({ shape: card, material: new MeshBasicMaterial({ map, alphaTest: 0.5, side: DoubleSide }) }, shown)
}

function places(track: Track, { share, color }: { share: number; color: Color }): Planted[] {
  const random = dice(63)
  return ROWS.flatMap((row) => [-1, 1].flatMap((side) => placeRow(track, row, side, color, random))).filter(() => random() < share)
}

function placeRow(track: Track, { away, every, size }: (typeof ROWS)[number], side: number, color: Color, random: () => number): Planted[] {
  const row = Array.from({ length: Math.floor(track.length / every) }, (_, i) => {
    const distance = i * every + random() * 4
    const { x, z, angle } = track.beside(distance, (away + random() * 5) * side)
    // Turned around, the same picture looks like another one.
    const turn = angle + (random() - 0.5) * 0.5 + (random() < 0.5 ? Math.PI : 0)
    return { distance, x, z, turn, size: size * (0.7 + random() * 0.55), color: vary(color, random) }
  })
  return row.filter(({ x, z }) => track.distanceTo(x, z) > away - 5)
}

function paintThicket(c: CanvasRenderingContext2D): void {
  const random = dice(5)
  const spread = (count: number, paint: (x: number, seed: number) => void) => {
    for (let i = 0; i < count; i++) paint(110 + ((i + random() * 0.7) / count) * (WIDE - 220), random() * 1e6)
  }
  spread(3, (x, seed) => paintPalm(c, x, HIGH, 400 + random() * 90, '#5b4a34', GREENS, seed))
  spread(5, (x, seed) => {
    const top = 130 + random() * 130
    paintTrunk(c, x, top, HIGH, 20, '#4b3d2c', '#7a6243')
    paintCrown(c, x, top, 105 + random() * 25, GREENS, seed)
    paintVine(c, x + 50, top + 30, 150 + random() * 110, '#3d8c3a', seed)
    paintVine(c, x - 65, top + 20, 110 + random() * 100, '#2b7536', seed + 1)
  })
  spread(9, (x, seed) => paintCrown(c, x, HIGH - 95 - random() * 60, 85, GREENS, seed))
  spread(9, (x, seed) => paintBroadLeaves(c, x, HIGH, 150 + random() * 90, SUNNY, seed))
}
