import { Group, type Object3D } from 'three'
import type { Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { beakShape, nostrils } from '../parts/beak'
import { addEyes } from '../parts/eyes'
import type { Plain } from '../parts/materials'
import { egg, join, place, tint } from '../parts/shapes'
import { beak, H, HINGE, lowerBeak, onHead } from './body'

const BEAK = '#f0b23e'
const TONGUE = '#d8485a'
const EYE = { at: onHead(0.13, 0.05, 0.135), size: 0.075 * H, look: [0.6, 0.05, 1] as Point, color: '#ffd23c', pupil: 0.8, lid: 0.3 }

/** Adds the upper beak and the eyes, and returns the material of the eyelids. */
export function addFace(to: Object3D, horn: Plain, full: boolean): Plain {
  const [x, y] = onHead(0, 0, 0)
  const bounds = within([x + 0.25 * H, x + 1.25 * H], [y - 0.2 * H, y + 0.15 * H], 0.13 * H)
  join(to, horn, [beakShape('pteranodon upper beak', beak(), bounds, full, BEAK), ...nostrils(onHead(0.56, 0.035, 0.066), 0.024 * H, full)], full)
  return addEyes(to, EYE, full)
}

/** The lower beak, in a group that turns around the hinge. */
export function addJaw(to: Object3D, horn: Plain, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.1 * H, 1.1 * H], [-0.15 * H, 0.1 * H], 0.12 * H)
  const tongue = tint(place(egg([0.2 * H, 0.02 * H, 0.035 * H], full), [0.42 * H, 0.03 * H, 0], [0, 0, -0.03]), TONGUE)
  join(group, horn, [beakShape('pteranodon lower beak', lowerBeak(), bounds, full, BEAK), tongue], full)
  return group
}
