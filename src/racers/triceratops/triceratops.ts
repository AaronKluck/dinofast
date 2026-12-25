import { SphereGeometry, type BufferGeometry } from 'three'
import { either, type Point } from '../../sculpt/fields'
import { within } from '../../sculpt/grid'
import { sculpt } from '../../sculpt/sculpt'
import { addFire } from '../parts/fire'
import { plain } from '../parts/materials'
import { once } from '../parts/once'
import { Rig } from '../parts/rig'
import { both, join, place } from '../parts/shapes'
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
  const lids = addHead(skull, paint, EVERYTHING, full)
  const jaw = addJaw(skull, paint, full)
  const burn = addFire(car.group, NOZZLE, full)
  return {
    group: car.group,
    axles: [REAR, FRONT],
    setColors(colors) {
      paint.set(colors)
      lids.color.set(colors.dark)
      car.paint.color.set(colors.car)
    },
    roll: car.roll,
    live(time, since) {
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

/** One hoof on the end of every toe, pointing away from the middle of the foot. */
const hooves = (toes: Point[], foot: Point, size: number, full: boolean): BufferGeometry[] =>
  toes.flatMap(([x, y, z]) => {
    const out = Math.atan2(z - foot[2], x - foot[0])
    const tip: Point = [x + Math.cos(out) * 0.03, y - 0.004, z + Math.sin(out) * 0.03]
    return both(tip).map((at) => place(hoof(size, full), at, [0, -out * Math.sign(at[2]), 0]))
  })

const hoof = (size: number, full: boolean) => new SphereGeometry(1, full ? 14 : 7, full ? 9 : 4).scale(size * 0.9, size * 0.85, size)
