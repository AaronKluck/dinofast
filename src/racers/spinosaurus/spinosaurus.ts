import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { claws } from '../parts/bones'
import { Glow } from '../parts/glow'
import { plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { join } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import { ease, pulse, type Racer } from '../racer'
import { BENCH, boatField, buildBoat, FRONT, REAR } from './boat'
import { body, FINGERS, H, SKULL, TAIL, TOES } from './body'
import { addFace, addJaw, ROOF } from './head'
import { BONES, pose, REST, type Joint } from './pose'
import { SAIL_MARKS, sails } from './sail'
import { addSplash, buildPuddle, LANDS } from './water'

const [BONE, CLAW] = ['#eadbb6', '#3b3029']
const BODY = body()

export function buildSpinosaurus(full: boolean): Racer {
  const boat = buildBoat(full)
  const rig = new Rig(boat.seat, REST, BONES)
  const [paint, sailPaint] = [new SkinPaint(), new SkinPaint()]
  addBody(rig, paint, sailPaint, full)
  join(boat.seat, plain(full, CLAW, 0.35), nails(full), full)
  const bone = plain(full, BONE, 0.32)
  const skull = rig.holder('skull', 'nose')
  const lids = addFace(skull, bone, full)
  const jaw = addJaw(skull, paint, bone, full)
  const splash = addSplash(boat.group, full)
  const glow = new Glow([boat.rubber, boat.water], [bone])
  return {
    group: boat.group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      sailPaint.set({ ...colors, main: colors.car })
      lids.color.set(colors.dark)
      boat.paint.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: boat.roll,
    leaves: { ...LANDS, build: () => buildPuddle(full) },
    live(time, since) {
      glow.live(time)
      rig.pose(pose(time, since))
      jaw.rotation.z = -0.1 + Math.sin(time * 2) * 0.02 - 0.45 * pulse([0.3, 0.45], [0.8, 1.2], since)
      const rear = pulse([0.3, 0.5], [0.66, 0.98], since)
      boat.wheelie.rotation.z = 0.36 * rear + 0.05 * pulse([0.98, 1.06], [1.06, 1.16], since)
      boat.slosh(ease(0.4, 0.6, since) * (1 - ease(1.6, 3.4, since)), 0.012 * Math.sin(time * 2.7) - 0.09 * rear)
      boat.spin(time * 11)
      splash(since)
    },
  }
}

function addBody(rig: Rig<Joint>, paint: SkinPaint, sailPaint: SkinPaint, full: boolean): void {
  const bounds = within([TAIL[3][0] - 0.12, SKULL[0] + 1.15 * H], [BENCH.y - 0.05, SKULL[1] + 0.32], 0.62)
  const soft = (part: string, make: () => BufferGeometry) => once(`spinosaurus ${part} ${full}`, () => rig.attach(make()))
  rig.addSoft(skin(full, paint, { mouth: ROOF }), soft('body', () => sculpt(BODY, bounds, full ? 0.027 : 0.058, either(BODY, boatField))), full)
  rig.addSoft(skin(full, sailPaint, { mouth: 'false', marks: SAIL_MARKS }), soft('sails', () => mergeGeometries(sails(BODY, full))), full)
}

/** Claws for the toes and fingers, which never move. */
const nails = (full: boolean): BufferGeometry[] => [
  ...TOES.flatMap(([x, y, z]) => claws(0.12, [x + 0.055, y - 0.005, z], [1, -0.28, 0], full)),
  ...FINGERS.flatMap(([x, y, z], i) => claws(i === 2 ? 0.16 : 0.12, [x + 0.05, y - 0.02, z - 0.01], [1, -0.7, -0.2], full)),
]
