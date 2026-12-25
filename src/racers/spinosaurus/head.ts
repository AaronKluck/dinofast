import { Group, type Object3D } from 'three'
import type { Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { nostrils } from '../parts/beak'
import { teeth } from '../parts/bones'
import { addEyes } from '../parts/eyes'
import { plain, tinted, type Plain } from '../parts/materials'
import { once } from '../parts/once'
import { egg, join, place } from '../parts/shapes'
import { skin, type SkinPaint } from '../parts/skin'
import { glsl } from '../parts/skin.glsl'
import { H, HINGE, jaw, onHead, SKULL } from './body'

const EYE = { at: onHead(0.12, 0.06, 0.14), size: 0.08 * H, look: [0.65, 0.05, 1] as Point, color: '#f7a823', pupil: 0.42, lid: 0.38 }
/** Places inside the mouth: under the snout, and on top of the jaw. */
export const ROOF = `n.y < -0.5 && abs(p.z) < ${glsl(0.1 * H)} && p.x > ${glsl(SKULL[0] + 0.12 * H)} && p.y > ${glsl(SKULL[1] - 0.22 * H)}`
const FLOOR = `n.y > 0.55 && p.x > ${glsl(SKULL[0])}`

/** Adds eyes, nostrils and upper teeth, and returns the material of the eyelids. */
export function addFace(to: Object3D, bone: Plain, full: boolean): Plain {
  const upper = teeth({ count: 11, size: 0.085 * H, y: -0.125 * H, from: 0.18 * H, to: 0.98 * H, wide: 0.058 * H, down: true }, full)
  join(to, bone, upper.map((tooth) => tooth.translate(...SKULL)), full)
  // Far back on the snout, so that he could breathe while fishing.
  join(to, tinted(full, 0.4), nostrils(onHead(0.56, 0.0, 0.05), 0.022 * H, full), full)
  return addEyes(to, EYE, full)
}

/** The returned group turns around the hinge. */
export function addJaw(to: Object3D, paint: SkinPaint, bone: Plain, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.16 * H, 1.12 * H], [-0.2 * H, 0.14 * H], 0.17 * H)
  join(group, skin(full, paint, { mouth: FLOOR, offset: HINGE }), [once(`spinosaurus jaw ${full}`, () => sculpt(jaw(), bounds, full ? 0.02 : 0.045))], full)
  join(group, plain(full, '#d8485a', 0.35), [place(egg([0.3 * H, 0.025 * H, 0.045 * H], full), [0.42 * H, 0.025 * H, 0], [0, 0, -0.02])], full)
  join(group, bone, teeth({ count: 10, size: 0.075 * H, y: 0.015 * H, from: 0.16 * H, to: 0.98 * H, wide: 0.046 * H, down: false }, full), full)
  return group
}
