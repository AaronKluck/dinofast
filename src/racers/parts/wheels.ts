import { BoxGeometry, CylinderGeometry, Group, type BufferGeometry, type Object3D } from 'three'
import type { Axle } from '../racer'
import type { CarMaterials } from './materials'
import { egg, join, lathe } from './shapes'

/** Turns wheels to match a distance driven. */
export type Roll = (distance: number) => void

/** Adds an off-road wheel on each side. */
export function addWheels(to: Object3D, axle: Axle, use: CarMaterials, full: boolean): Roll {
  const spins = [-1, 1].map((side) => {
    const wheel = new Group()
    wheel.position.set(axle.x, axle.r, axle.z * side)
    wheel.rotation.y = side < 0 ? Math.PI : 0
    const spin = new Group()
    join(spin, use.rubber, tire(axle, full), full)
    join(spin, use.paint, [hub(axle, full)], full)
    join(spin, use.chrome, bolts(axle, full), full)
    to.add(wheel.add(spin))
    return spin
  })
  return (distance) => spins.forEach((spin, i) => (spin.rotation.z = (i ? -distance : distance) / axle.r))
}

const rimOf = (axle: Axle) => axle.r * 0.52

/** A ring with rounded shoulders and two rows of knobs. Like all wheel parts, its outer side faces +z. */
function tire(axle: Axle, full: boolean): BufferGeometry[] {
  const { r, w } = axle
  const rim = rimOf(axle)
  const soft = w * 0.34
  const shoulders = [-1, 1].flatMap((end) => shoulder(r * 0.945 - soft, w / 2 - soft, soft, end, full ? 7 : 3))
  const outline = [[rim, -w * 0.36], [rim, -w / 2 + soft * 0.4], ...shoulders, [rim, w / 2 - soft * 0.4], [rim, w * 0.36]]
  return [turned(outline, full), ...knobs(axle)]
}

/** A quarter circle from the side of the tire to the part that touches the road, or back. */
function shoulder(out: number, along: number, soft: number, end: number, steps: number): number[][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((end < 0 ? i : steps - i) / steps) * (Math.PI / 2)
    return [out + Math.sin(a) * soft, end * (along + Math.cos(a) * soft)]
  })
}

function knobs({ r, w }: Axle): BufferGeometry[] {
  const count = Math.round(6 + r * 19)
  const long = ((Math.PI * 2 * r) / count) * 0.55
  return Array.from({ length: count * 2 }, (_, i) => {
    const row = i % 2 ? 1 : -1
    const knob = new BoxGeometry(long, r * 0.16, w * 0.42).rotateY(row * 0.25)
    return knob.translate(0, r * 0.92, row * w * 0.21).rotateZ(((i + 1) / count) * Math.PI)
  })
}

function hub(axle: Axle, full: boolean): BufferGeometry {
  const { w } = axle
  const rim = rimOf(axle)
  const out = w * 0.4
  const dish = [[0.8, out - w * 0.2], [0.3, out - w * 0.14], [0.24, out - w * 0.02], [0.0001, out - w * 0.02]]
  const edge = [[0.0001, -w * 0.36], [1, -w * 0.36], [1, out + 0.02], [0.94, out + 0.035], [0.86, out]]
  return turned([...edge, ...dish].map(([a, z]) => [a * rim, z]), full)
}

function bolts(axle: Axle, full: boolean): BufferGeometry[] {
  const { w } = axle
  const rim = rimOf(axle)
  const cap = egg([rim * 0.19, rim * 0.19, rim * 0.19], full).translate(0, 0, w * 0.4)
  const ring = Array.from({ length: 6 }, (_, i) => {
    const bolt = new CylinderGeometry(rim * 0.075, rim * 0.075, w * 0.12, 6).rotateX(Math.PI / 2)
    return bolt.translate(rim * 0.54, 0, w * 0.26).rotateZ((i / 6) * Math.PI * 2)
  })
  return [cap, ...ring]
}

/** Spins an outline of [distance from the axle, place along it] points. */
const turned = (outline: number[][], full: boolean) => lathe(outline, full ? 60 : 20).rotateX(Math.PI / 2)
