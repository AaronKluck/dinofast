import { Group, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { claws } from '../parts/bones'
import { addFire } from '../parts/fire'
import { Glow } from '../parts/glow'
import { plain, tinted, type Plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { both, horn, join } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import { pulse, type Racer } from '../racer'
import { body, FINGERS, H, RAISED_TOE, SKULL, TAIL_TIP, TOES } from './body'
import { buildCar, carField, DECK, FRONT, NOZZLE, REAR } from './car'
import { feathers } from './feathers'
import { addFace, addJaw, ROOF } from './head'
import { BONES, height, pose, REST, springStretch, type Joint } from './pose'

const [BONE, CLAW] = ['#eadbb6', '#3b3029']
const BODY = body()

export function buildVelociraptor(full: boolean): Racer {
  const group = new Group()
  const car = buildCar(full)
  group.add(car.body)
  const rig = new Rig(car.body, REST, BONES)
  const [paint, plumes, bone] = [new SkinPaint(), tinted(full, 0.75), plain(full, BONE, 0.3)]
  addBody(rig, paint, full)
  rig.addSoft(plumes, once(`velociraptor feathers ${full}`, () => mergeGeometries(feathers(rig, full))), full)
  addClaws(car.body, bone, full)
  const skull = rig.holder('skull', 'nose')
  const lids = addFace(skull, bone, full)
  const jaw = addJaw(skull, paint, bone, full)
  const burn = addFire(car.body, NOZZLE, full)
  const glow = new Glow([car.rubber, plumes], [bone])
  return {
    group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      lids.color.set(colors.dark)
      for (const m of [car.paint, plumes]) m.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: car.roll,
    height,
    live(time, since) {
      glow.live(time)
      rig.pose(pose(time, since))
      jaw.rotation.z = -0.1 + Math.sin(time * 2.6) * 0.02 - 0.5 * pulse([0.26, 0.42], [1.1, 1.3], since)
      car.stretch(springStretch(since))
      car.body.position.y = height(since)
      car.body.rotation.z = tilt(since)
      burn(pulse([0.34, 0.44], [2.3, 2.7], since), since)
    },
  }
}

/** The nose goes up at the start of the jump, and down to land. */
const tilt = (since: number): number => 0.34 * pulse([0.32, 0.46], [0.5, 0.95], since) - 0.24 * pulse([0.7, 1.05], [1.18, 1.32], since)

function addBody(rig: Rig<Joint>, paint: SkinPaint, full: boolean): void {
  const bounds = within([TAIL_TIP[0] - 0.12, SKULL[0] + H], [DECK.y - 0.06, SKULL[1] + 0.32], 0.6)
  const shape = once(`velociraptor body ${full}`, () => rig.attach(sculpt(BODY, bounds, full ? 0.025 : 0.05, either(BODY, carField))))
  rig.addSoft(skin(full, paint, { mouth: ROOF }), shape, full)
}

/** The claws of the toes and fingers, which never move. The famous one on each foot is long and curved. */
function addClaws(to: Object3D, bone: Plain, full: boolean): void {
  const small = [
    ...TOES.flatMap(([x, y, z]) => claws(0.1, [x + 0.05, y - 0.004, z], [1, -0.25, 0], full)),
    ...FINGERS.flatMap(([x, y, z]) => claws(0.09, [x + 0.02, y - 0.045, z], [0.3, -1, 0], full)),
  ]
  join(to, plain(full, CLAW, 0.35), small, full)
  const [x, y, z] = RAISED_TOE
  const sickle = [[x - 0.02, y, z], [x + 0.05, y + 0.045, z], [x + 0.13, y + 0.035, z], [x + 0.2, y - 0.045, z]] as const
  join(to, bone, [0, 1].map((side) => horn(sickle.map((p) => both(p)[side]), 0.042, full)), full)
}
