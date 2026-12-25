import { Group, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { middleJoint, Rig } from './rig'

const v = (x: number, y: number) => new Vector3(x, y, 0)

it('keeps both halves of a limb the same length when it bends', () => {
  const rest: [Vector3, Vector3, Vector3] = [v(0, 2), v(0.3, 1), v(0, 0)]
  const [a, b] = [v(0.4, 1.5), v(0, 0)]
  const knee = middleJoint(a, b, rest)
  expect(knee.distanceTo(a)).toBeCloseTo(rest[0].distanceTo(rest[1]))
  expect(knee.distanceTo(b)).toBeCloseTo(rest[1].distanceTo(rest[2]))
  expect(knee.x).toBeGreaterThan(0)
})

it('carries hard things along with their bone', () => {
  const root = new Group()
  const rig = new Rig(root, { neck: v(0, 1), nose: v(1, 1) }, [['neck', 'nose', 0.2]])
  const tooth = new Group()
  tooth.position.set(1, 1, 0)
  rig.holder('neck', 'nose').add(tooth)
  rig.pose({ neck: v(2, 1), nose: v(2, 2) })
  root.updateMatrixWorld(true)
  const at = tooth.getWorldPosition(new Vector3())
  expect(at.x).toBeCloseTo(2)
  expect(at.y).toBeCloseTo(2)
})
