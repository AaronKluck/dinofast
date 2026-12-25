import { either } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { hooves } from '../parts/feet'
import { addFire } from '../parts/fire'
import { Glow } from '../parts/glow'
import { plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { join } from '../parts/shapes'
import { skin, SkinPaint } from '../parts/skin'
import type { Racer } from '../racer'
import { body, FINGERS, PALM, SKULL, SOLE, TAIL_TIP, TOES } from './body'
import { buildCar, carField, FRONT, NOZZLE, PAN, REAR } from './car'
import { addHead, addJaw, HEAD } from './head'
import { BONES, charge, pose, REST, type Charge, type Joint } from './pose'

const HOOF = '#4a3d33'
const BODY = body()
const EVERYTHING = either(BODY, HEAD, carField)

export function buildTriceratops(full: boolean): Racer {
  const car = buildCar(full)
  const rig = new Rig(car.seat, REST, BONES)
  const skull = rig.holder('skull', 'nose')
  const paint = new SkinPaint()
  addBody(rig, paint, full)
  join(car.seat, plain(full, HOOF, 0.4), [...hooves(TOES, SOLE, 0.058, full), ...hooves(FINGERS, PALM, 0.055, full)], full)
  const { lids, bone } = addHead(skull, paint, EVERYTHING, full)
  const jaw = addJaw(skull, paint, full)
  const burn = addFire(car.group, NOZZLE, full)
  const glow = new Glow(car.group, [REAR, FRONT], [bone])
  return {
    group: car.group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      lids.color.set(colors.dark)
      car.paint.color.set(colors.car)
    },
    setReady: (ready) => glow.setReady(ready),
    roll: car.roll,
    live(time, since) {
      glow.live(time)
      const now = charge(since)
      rig.pose(pose(time, now))
      jaw.rotation.z = Math.sin(time * 1.9) * 0.02 - gape(now)
      car.tilt(0.1 * now.back - 0.1 * now.ram + 0.05 * now.toss + 0.012 * now.shake)
      burn(now.ram, since)
    },
  }
}

/** How far the mouth is open: wide to bellow, and almost shut to charge. */
const gape = ({ back, ram, toss }: Charge): number => 0.07 + 0.42 * back + 0.3 * toss - 0.06 * ram

function addBody(rig: Rig<Joint>, paint: SkinPaint, full: boolean): void {
  const bounds = within([TAIL_TIP[0] - 0.13, SKULL[0] + 0.35], [PAN.y - 0.1, 2.5], 0.75)
  const shape = once(`triceratops body ${full}`, () => rig.attach(sculpt(BODY, bounds, full ? 0.032 : 0.069, EVERYTHING)))
  rig.addSoft(skin(full, paint, { mouth: 'false' }), shape, full)
}
