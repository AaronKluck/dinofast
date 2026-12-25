import { Group, MeshBasicMaterial, SkinnedMesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { expect, it } from 'vitest'
import { limb, type Field, type Point } from '../../sculpt/fields'
import { Rig, SIDES, type Joints } from '../parts/rig'
import { armFeathers } from './feathers'
import { bounce, jump } from './jump'
import { BONES, pose, REST, type Joint } from './pose'

/** The legs, as thick as in `body.ts`, but bent like the pose. */
function legs(joints: Joints<Joint>): Field {
  const parts = SIDES.flatMap((side) => {
    const at = (name: 'hip' | 'knee' | 'ankle' | 'sole') => joints[`${side}-${name}`].toArray() as Point
    return [limb(at('hip'), at('knee'), 0.17, 0.095), limb(at('knee'), at('ankle'), 0.092, 0.056), limb(at('ankle'), at('sole'), 0.056, 0.062)]
  })
  return (x, y, z) => Math.min(...parts.map((part) => part(x, y, z)))
}

/** How far the arm feathers are from the legs at a moment of the pounce. Less than 0 is inside. */
function gap(rig: Rig<Joint>, mesh: SkinnedMesh, joints: Joints<Joint>): number {
  rig.pose(joints)
  mesh.parent!.updateMatrixWorld(true)
  mesh.skeleton.update()
  const distance = legs(joints)
  const points = Array.from({ length: mesh.geometry.getAttribute('position').count }, (_, i) => mesh.getVertexPosition(i, new Vector3()))
  return Math.min(...points.map(({ x, y, z }) => distance(x, y, z)))
}

it.each([['jump', jump], ['bounce', (since: number) => bounce(since, 2.5)]])('keeps the arm feathers out of the legs during the %s', (_, at) => {
  const group = new Group()
  const rig = new Rig(group, REST, BONES)
  rig.addSoft(new MeshBasicMaterial(), mergeGeometries(armFeathers(rig, false)), false)
  const mesh = group.children.find((child) => child instanceof SkinnedMesh)!
  for (let since = 0; since < 2.2; since += 0.04) {
    const { crouch, leap } = at(since)
    expect(gap(rig, mesh, pose(since, crouch, leap))).toBeGreaterThan(0.03)
  }
})
