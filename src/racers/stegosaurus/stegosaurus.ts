import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { hooves } from '../parts/feet'
import { Glow } from '../parts/glow'
import { plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { horn, join } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import { Trail } from '../parts/trail'
import { pulse, type Racer } from '../racer'
import { body, FINGERS, onHead, PALM, SOLE, TAIL, TOES } from './body'
import { buildCar, carField, FRONT, REAR, TABLE } from './car'
import { addFace, addJaw, ROOF } from './head'
import { plates } from './plates'
import { BONES, floorTurn, pose, REST, tailEdge, type Joint } from './pose'

const HOOF = '#4a3d33'
const BONE = '#eee0bd'
const BODY = body()
/** Behind and to the right, for when nobody says where the target is. */
const ANYWHERE = 0.9
/** How far back in time the white trail behind the tail goes. */
const TRAIL_SECONDS = 0.13
/** When there is a trail, in seconds since the power was used. */
const SWEEP = [0.2, 0.55]
/** Dark where the plates grow out of the back, and pale at their tips. */
const PLATE_MARKS = `c = mix(uDark, c, smoothstep(0.55, 0.72, vShade));
  c = mix(c, vec3(1.0, 0.92, 0.62), 0.6 * smoothstep(0.8, 1.0, vShade));`

export function buildStegosaurus(full: boolean): Racer {
  const car = buildCar(full)
  const rig = new Rig(car.seat, REST, BONES)
  const [paint, platePaint] = [new SkinPaint(), new SkinPaint()]
  addBody(rig, paint, platePaint, full)
  join(car.seat, plain(full, HOOF, 0.4), [...hooves(TOES, SOLE, 0.056, full), ...hooves(FINGERS, PALM, 0.048, full)], full)
  const bone = plain(full, BONE, 0.34)
  join(rig.holder('tail2', 'tail3'), bone, spikes(full), full)
  const skull = rig.holder('skull', 'nose')
  const lids = addFace(skull, full)
  const jaw = addJaw(skull, paint, full)
  const trail = new Trail(car.group)
  const glow = new Glow(car.group, [REAR, FRONT], [bone])
  return {
    group: car.group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      platePaint.set({ ...colors, main: colors.car, belly: colors.car })
      lids.color.set(colors.dark)
      car.paint.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: car.roll,
    live(time, since, target = ANYWHERE) {
      glow.live(time)
      rig.pose(pose(time, since, target))
      car.turn(floorTurn(since, target))
      jaw.rotation.z = Math.sin(time * 1.8) * 0.02 - 0.06 - 0.4 * pulse([0.17, 0.3], [0.7, 1.2], since)
      if (since > SWEEP[0] && since < SWEEP[1]) trail.show((ago) => tailEdge(time, since - ago * TRAIL_SECONDS, target))
      else trail.hide()
    },
  }
}

function addBody(rig: Rig<Joint>, paint: SkinPaint, platePaint: SkinPaint, full: boolean): void {
  const bounds = within([TAIL[3][0] - 0.15, onHead(0.65, 0, 0)[0]], [TABLE.y - 0.08, 2.65], 0.7)
  const soft = (part: string, make: () => BufferGeometry) => once(`stegosaurus ${part} ${full}`, () => rig.attach(make()))
  rig.addSoft(skin(full, paint, { mouth: ROOF }), soft('body', () => sculpt(BODY, bounds, full ? 0.027 : 0.058, either(BODY, carField))), full)
  rig.addSoft(skin(full, platePaint, { mouth: 'false', marks: PLATE_MARKS }), soft('plates', () => mergeGeometries(plates(BODY, full))), full)
}

/** The four tail spikes, pointing out to the sides and back. Scientists call them a thagomizer, after a cartoon. */
function spikes(full: boolean): BufferGeometry[] {
  const spike = (x: number, y: number, side: number) =>
    horn([[x, y, 0.03 * side], [x - 0.1, y + 0.12, 0.25 * side], [x - 0.27, y + 0.2, 0.52 * side]], 0.062, full)
  return [-1, 1].flatMap((side) => [spike(-2.1, 1.98, side), spike(-2.34, 2.01, side)])
}
