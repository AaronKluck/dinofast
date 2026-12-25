import type { BufferGeometry } from 'three'
import type { Field, Point } from '../../sculpt/fields'
import type { Bounds } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { once } from './once'
import { both, egg, place, tint } from './shapes'

/** A beak, sculpted like skin but made of horn. For the `tinted` material. */
export const beakShape = (name: string, field: Field, bounds: Bounds, full: boolean, color = '#75614a'): BufferGeometry =>
  once(`${name} ${full}`, () => tint(sculpt(field, bounds, full ? 0.018 : 0.04), color))

export const nostrils = (at: Point, size: number, full: boolean): BufferGeometry[] =>
  both(at).map((p) => tint(place(egg([size, size * 0.7, size * 0.6], full), p, [0, 0.3 * Math.sign(p[2]), 0.5]), '#241c18'))
