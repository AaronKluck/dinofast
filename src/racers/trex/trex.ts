import { Group, type BufferGeometry, type Material, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { claws, spines, teeth } from '../parts/bones'
import { addEyes } from '../parts/eyes'
import { Glow } from '../parts/glow'
import { plain, type Plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { both, egg, join, place } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import { pulse, type Racer } from '../racer'
import { body, FINGERS, H, HINGE, jaw, onHead, SKULL, TAIL_TIP, TOES } from './body'
import { buildCar, carField, FRONT, PLATE, REAR } from './car'
import { BONES, pose, REST, type Joint } from './pose'

const BONE = '#eadbb6'
const CLAW = '#3b3029'
const SHAPE = body()
/** Places inside the mouth: under the snout, and on top of the jaw. */
const ROOF = `n.y < -0.45 && p.y < ${SKULL[1].toFixed(3)} && p.x > ${(SKULL[0] + 0.1 * H).toFixed(3)} && p.y > ${(SKULL[1] - 0.3 * H).toFixed(3)}`
const FLOOR = `n.y > 0.55 && p.x > ${SKULL[0].toFixed(3)}`

export function buildTrex(full: boolean): Racer {
  const car = buildCar(full)
  const rig = new Rig(car.seat, REST, BONES)
  const head = rig.holder('skull', 'nose')
  const paint = new SkinPaint()
  const scutes = plain(full, '#ffffff', 0.7)
  addBody(rig, skin(full, paint, { mouth: ROOF }), scutes, full)
  join(car.seat, plain(full, CLAW, 0.35), nails(full), full)
  const bone = plain(full, BONE, 0.32)
  const lids = addFace(head, bone, full)
  const jaw = addJaw(head, paint, bone, full)
  const glow = new Glow(car.group, [REAR, FRONT], [bone], [scutes])
  return {
    group: car.group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      for (const m of [lids, scutes]) m.color.set(colors.dark)
      car.paint.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: car.roll,
    live(time, since) {
      glow.live(time)
      rig.pose(pose(time, since))
      jaw.rotation.z = -0.28 - 0.62 * bite(time, since)
      car.wheelie.rotation.z = 0.14 * pulse([0.02, 0.3], [0.36, 0.52], since)
    },
  }
}

/** How much further the mouth is open than usual: wide for the lunge, then shut with a snap. */
const bite = (time: number, since: number): number =>
  0.75 * pulse([0.05, 0.35], [0.54, 0.61], since) - 0.42 * pulse([0.54, 0.61], [1.0, 1.5], since) + Math.sin(time * 2.1) * 0.03

function addBody(rig: Rig<Joint>, hide: Material, scutes: Material, full: boolean): void {
  const bounds = within([TAIL_TIP - 0.13, SKULL[0] + 1.05 * H], [PLATE.y - 0.1, 2.75], 0.8)
  const soft = (part: string, make: () => BufferGeometry) => once(`trex ${part} ${full}`, () => rig.attach(make()))
  rig.addSoft(hide, soft('body', () => sculpt(SHAPE, bounds, full ? 0.028 : 0.06, either(SHAPE, carField))), full)
  rig.addSoft(scutes, soft('spines', () => mergeGeometries(spines(SHAPE, SKULL[0] - 0.3 * H, TAIL_TIP + 0.27, 26, 0.115, full))), full)
}

/** Claws for the toes and fingers, which never move. */
const nails = (full: boolean) => [
  ...TOES.flatMap(([, [x, y, z]]) => claws(0.13, [x + 0.06, y - 0.005, z], [1, -0.28, (z - PLATE.z) * 1.5], full)),
  ...FINGERS.flatMap(([, [x, y, z]]) => claws(0.09, [x + 0.02, y - 0.04, z], [0.35, -1, 0], full)),
]

/** Adds eyes, nostrils and upper teeth, and returns the material of the eyelids. */
function addFace(head: Object3D, bone: Plain, full: boolean): Plain {
  const upper = teeth({ count: 9, size: 0.11 * H, y: -0.18 * H, from: 0.18 * H, to: 0.87 * H, wide: 0.115 * H, down: true }, full)
  join(head, bone, upper.map((t) => t.translate(...SKULL)), full)
  join(head, plain(full, CLAW, 0.35), nostrils(full), full)
  return addEyes(head, { at: onHead(0.17, 0.115, 0.205), size: 0.092 * H, look: [0.62, 0.04, 1], color: '#f2b522', pupil: 0.5, lid: 0.4 }, full)
}

const nostrils = (full: boolean) =>
  both(onHead(0.87, 0.105, 0.1)).map((at) => place(egg([0.028 * H, 0.02 * H, 0.03 * H], full), at, [0, 0.6 * Math.sign(at[2]), 0.5]))

/** The returned group turns around the hinge. */
function addJaw(to: Object3D, paint: SkinPaint, bone: Plain, full: boolean): Group {
  const group = new Group()
  group.position.set(...HINGE)
  to.add(group)
  const bounds = within([-0.3 * H, 0.95 * H], [-0.3 * H, 0.25 * H], 0.3 * H)
  join(group, skin(full, paint, { mouth: FLOOR, offset: HINGE }), [once(`trex jaw ${full}`, () => sculpt(jaw(), bounds, full ? 0.022 : 0.048))], full)
  join(group, plain(full, '#d8485a', 0.35), [place(egg([0.32 * H, 0.035 * H, 0.085 * H], full), [0.42 * H, 0.02 * H, 0], [0, 0, 0.04])], full)
  const lower = teeth({ count: 8, size: 0.088 * H, y: 0.005 * H, from: 0.18 * H, to: 0.79 * H, wide: 0.098 * H, down: false }, full)
  join(group, bone, lower, full)
  return group
}
