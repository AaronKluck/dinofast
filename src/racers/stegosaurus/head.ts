import { Group, type Object3D } from 'three'
import type { Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { beakShape, nostrils } from '../parts/beak'
import { addEyes } from '../parts/eyes'
import { tinted, type Plain } from '../parts/materials'
import { once } from '../parts/once'
import { egg, join, place, tint } from '../parts/shapes'
import { skin, type SkinPaint } from '../parts/skin'
import { glsl } from '../parts/skin.glsl'
import { beak, H, HINGE, jaw, lowerBeak, onHead, SKULL } from './body'

const TONGUE = '#d8485a'
const EYE = { at: onHead(0.13, 0.055, 0.15), size: 0.082 * H, look: [0.72, 0.06, 1] as Point, color: '#8fc63f', pupil: 0.85, lid: 0.34 }
/** Places inside the mouth: under the snout, and on top of the jaw. */
export const ROOF = `n.y < -0.55 && abs(p.z) < ${glsl(0.13 * H)} && p.x > ${glsl(SKULL[0] + 0.1 * H)} && p.y < ${glsl(SKULL[1] - 0.12 * H)} && p.y > ${glsl(SKULL[1] - 0.24 * H)}`
const FLOOR = `n.y > 0.6 && p.x > ${glsl(SKULL[0] + 0.1 * H)}`

/** Adds the hard parts of the face and the eyes, and returns the material of the eyelids. */
export function addFace(to: Object3D, full: boolean): Plain {
  const bounds = within([SKULL[0] + 0.3 * H, SKULL[0] + 0.7 * H], [SKULL[1] - 0.3 * H, SKULL[1] + 0.1 * H], 0.13 * H)
  join(to, tinted(full, 0.34), [beakShape('stegosaurus upper beak', beak(), bounds, full), ...nostrils(onHead(0.35, 0.028, 0.08), 0.024 * H, full)], full)
  return addEyes(to, EYE, full)
}

/** The returned group turns around the hinge. */
export function addJaw(to: Object3D, paint: SkinPaint, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.15 * H, 0.55 * H], [-0.2 * H, 0.15 * H], 0.16 * H)
  const shape = once(`stegosaurus jaw ${full}`, () => sculpt(jaw(), bounds, full ? 0.02 : 0.05))
  join(group, skin(full, paint, { mouth: FLOOR, offset: HINGE }), [shape], full)
  const beakBounds = within([0.25 * H, 0.65 * H], [-0.16 * H, 0.1 * H], 0.12 * H)
  join(group, tinted(full, 0.35), [beakShape('stegosaurus lower beak', lowerBeak(), beakBounds, full), tongue(full)], full)
  return group
}

const tongue = (full: boolean) => tint(place(egg([0.18 * H, 0.03 * H, 0.055 * H], full), [0.25 * H, 0.032 * H, 0], [0, 0, -0.05]), TONGUE)
