import { Group, MeshBasicMaterial, type Object3D } from 'three'
import type { Point } from '../../sculpt/fields'
import { both, join, lathe, place, tint } from './shapes'

const OUTLINE = [[0.06, 0], [0.13, 0.16], [0.12, 0.36], [0.065, 0.66], [0.0001, 1]]

/** Sets how strong the fire is, from 0 (out) to 1. It flickers with time. */
export type Burn = (strength: number, time: number) => void

/** Adds flames behind a pair of exhausts, white hot at the pipe and red at the tips. `nozzle` is the end of the right one. */
export function addFire(to: Object3D, [x, y, z]: Point, full: boolean): Burn {
  const fire = new Group()
  fire.position.x = x
  const flames = both([0, y, z]).map((at) => place(flame(full), at, [0, 0, 1.3]))
  join(fire, new MeshBasicMaterial({ vertexColors: true }), flames, false)
  to.add(fire)
  return (strength, time) => {
    fire.visible = strength > 0.02
    fire.scale.set(strength * (1 + 0.16 * Math.sin(time * 61)), 0.6 + 0.4 * strength, 1)
  }
}

const flame = (full: boolean) =>
  tint(lathe(OUTLINE, full ? 16 : 8), '#fff3b0', (_, y) => (y > 0.5 ? ['#e8341c', 0.3 + y * 0.8] : ['#ff9d1f', y * 2.4]))
