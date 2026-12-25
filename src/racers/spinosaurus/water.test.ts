import { Box3, Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { addSplash, buildPuddle, LANDS } from './water'

describe('the splash', () => {
  const group = new Group()
  const splash = addSplash(group, false)
  const drops = group.children[0] as InstancedMesh
  const places = (since: number): Vector3[] => {
    splash(since)
    const at = new Matrix4()
    return Array.from({ length: drops.count }, (_, i) => (drops.getMatrixAt(i, at), new Vector3().setFromMatrixPosition(at)))
  }

  it('can only be seen while the water flies', () => {
    for (const [since, seen] of [[0.2, false], [0.7, true], [99, false]] as const) {
      splash(since)
      expect(drops.visible).toBe(seen)
    }
  })

  it('flies behind the boat, and never under the road', () => {
    for (const since of [0.4, 0.7, 1, 1.4]) {
      for (const { x, y } of places(since)) {
        expect(x).toBeLessThanOrEqual(-1.4)
        expect(y).toBeGreaterThanOrEqual(0)
      }
    }
    expect(Math.min(...places(LANDS.when).map((p) => p.x))).toBeLessThan(LANDS.x)
  })
})

it('leaves a flat puddle, smaller than the road is wide', () => {
  const size = new Box3().setFromObject(buildPuddle(false)).getSize(new Vector3())
  expect(size.y).toBeLessThan(0.05)
  expect(Math.max(size.x, size.z)).toBeLessThan(4)
})
