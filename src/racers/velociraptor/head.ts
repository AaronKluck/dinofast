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

const EYE = { at: onHead(0.13, 0.05, 0.135), size: 0.078 * H, look: [0.75, 0.04, 1] as Point, color: '#b8e02c', pupil: 0.42, lid: 0.4 }
/** Places inside the mouth: under the snout, and on top of the jaw. */
export const ROOF = `n.y < -0.5 && abs(p.z) < ${glsl(0.1 * H)} && p.x > ${glsl(SKULL[0] + 0.12 * H)} && p.y > ${glsl(SKULL[1] - 0.2 * H)}`
const FLOOR = `n.y > 0.55 && p.x > ${glsl(SKULL[0])}`

/** Adds eyes, nostrils and upper teeth, and returns the material of the eyelids. */
export function addFace(to: Object3D, bone: Plain, full: boolean): Plain {
  const upper = teeth({ count: 9, size: 0.062 * H, y: -0.112 * H, from: 0.16 * H, to: 0.76 * H, wide: 0.062 * H, down: true }, full)
  join(to, bone, upper.map((tooth) => tooth.translate(...SKULL)), full)
  join(to, tinted(full, 0.4), nostrils(onHead(0.77, 0.01, 0.055), 0.02 * H, full), full)
  return addEyes(to, EYE, full)
}

/** The returned group turns around the hinge. */
export function addJaw(to: Object3D, paint: SkinPaint, bone: Plain, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.15 * H, 0.9 * H], [-0.18 * H, 0.13 * H], 0.16 * H)
  join(group, skin(full, paint, { mouth: FLOOR, offset: HINGE }), [once(`velociraptor jaw ${full}`, () => sculpt(jaw(), bounds, full ? 0.018 : 0.04))], full)
  join(group, plain(full, '#d8485a', 0.35), [place(egg([0.26 * H, 0.022 * H, 0.045 * H], full), [0.38 * H, 0.03 * H, 0], [0, 0, 0.03])], full)
  join(group, bone, teeth({ count: 8, size: 0.05 * H, y: 0.018 * H, from: 0.16 * H, to: 0.7 * H, wide: 0.055 * H, down: false }, full), full)
  return group
}
