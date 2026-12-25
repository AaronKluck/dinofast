import { Group } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { hooves } from '../parts/feet'
import { Glow } from '../parts/glow'
import { plain, tinted } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { join } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import { glsl } from '../parts/skin.glsl'
import { ease, pulse, type Racer } from '../racer'
import { arms } from './arms'
import { body, CREST_TIP, H, SKULL, SOLE, TAIL_TIP, TOES } from './body'
import { buildCar, carField, FRONT, PERCH, REAR } from './car'
import { addFace, addJaw } from './head'
import { ARM_BONES, BODY_BONES, flight, height, pose, REST, type Joint } from './pose'
import { Wings } from './wings'

const CLAW = '#3a302a'
const BODY = body()
/** The crest is bright, with a dark tip and a dark band. */
const CREST_MARKS = /* glsl */ `{
  float back = (${glsl(SKULL[0])} - p.x) / ${glsl(H)};
  float on = smoothstep(0.1, 0.2, back) * step(${glsl(SKULL[1] + 0.1 * H)}, p.y);
  float dark = max(smoothstep(0.7, 0.74, back), smoothstep(0.36, 0.4, back) * (1.0 - smoothstep(0.5, 0.54, back)));
  c = mix(c, mix(vec3(0.95, 0.55, 0.1), uDark, dark), on);
}`

export function buildPteranodon(full: boolean): Racer {
  const group = new Group()
  const car = buildCar(full)
  group.add(car.body)
  const rig = new Rig(car.body, REST, [...BODY_BONES, ...ARM_BONES])
  const paint = new SkinPaint()
  addBody(rig, paint, full)
  join(car.body, plain(full, CLAW, 0.4), hooves(TOES, SOLE, 0.036, full), full)
  const skull = rig.holder('skull', 'nose')
  const horn = tinted(full, 0.32)
  const lids = addFace(skull, horn, full)
  const jaw = addJaw(skull, horn, full)
  const wings = new Wings(car.body, paint, full)
  const glow = new Glow([car.rubber, wings.material])
  return {
    group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      lids.color.set(colors.dark)
      car.paint.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: car.roll,
    height,
    live(time, since) {
      glow.live(time)
      const now = flight(since)
      const joints = pose(time, now)
      rig.pose(joints)
      wings.stretch(joints, now.open)
      jaw.rotation.z = Math.sin(time * 1.7) * 0.015 - 0.03 - 0.3 * pulse([0.1, 0.35], [0.9, 1.3], since)
      car.spin(time * 7 + 90 * ease(0, 4, since))
      car.body.position.y = height(since)
      car.body.rotation.set(0.07 * now.soar * Math.sin(time * 2.1), 0, climb(since))
    },
  }
}

/** The nose goes up to take off, and down a bit before landing. */
const climb = (since: number): number => 0.24 * pulse([0.4, 0.65], [0.8, 1.25], since) - 0.12 * pulse([3.05, 3.35], [3.45, 3.75], since)

function addBody(rig: Rig<Joint>, paint: SkinPaint, full: boolean): void {
  const bounds = within([TAIL_TIP[0] - 0.12, 1.3], [PERCH.y - 0.08, CREST_TIP[1] + 0.15], 0.5)
  const shape = once(`pteranodon body ${full}`, () => {
    const trunk = rig.attach(sculpt(BODY, bounds, full ? 0.025 : 0.052, either(BODY, carField)), (from) => !from.includes('arm'))
    return mergeGeometries([trunk, ...arms(rig, full)])
  })
  rig.addSoft(skin(full, paint, { mouth: 'false', marks: CREST_MARKS }), shape, full)
}
