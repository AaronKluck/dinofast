import { Box3, Mesh, MeshPhongMaterial, type Group } from 'three'
import { describe, expect, it } from 'vitest'
import { RACERS } from '.'

const meshes = (group: Group): Mesh[] => {
  const found: Mesh[] = []
  group.traverse((o) => void (o instanceof Mesh && found.push(o)))
  return found
}
const triangles = (group: Group): number =>
  meshes(group).reduce((sum, m) => sum + (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3, 0)

describe.each(RACERS)('$name', ({ build, colors }) => {
  const [full, light] = [build(true), build(false)]

  it('stays within the budget', () => {
    expect(triangles(full.group)).toBeLessThan(120_000)
    expect(triangles(light.group)).toBeLessThan(26_000)
    expect(meshes(light.group).length).toBeLessThanOrEqual(30)
  })

  it('is quick to build again, because copies share the slow parts', () => {
    const start = performance.now()
    build(true)
    expect(performance.now() - start).toBeLessThan(150)
  })

  it('stands on the ground and fits on the track', () => {
    light.live(0, 99)
    const { min, max } = new Box3().setFromObject(light.group)
    expect(min.y).toBeCloseTo(0, 1)
    expect(max.x - min.x).toBeLessThan(5.6)
    expect(max.z).toBeLessThan(1.4)
  })

  it('has wheels that touch the ground on both sides', () => {
    for (const { r, w, z } of full.axles) expect(Math.min(r, w, z)).toBeGreaterThan(0)
  })

  it('shows its power clearly, and gets back to where it started', () => {
    const outline = (since: number) => {
      light.live(0, since)
      return new Box3().setFromObject(light.group, true)
    }
    const [before, after] = [outline(99), outline(5)]
    const change = [0.2, 0.4, 0.6, 0.8].map(outline).map((b) => b.max.distanceTo(before.max) + b.min.distanceTo(before.min))
    expect(Math.max(...change)).toBeGreaterThan(0.3)
    expect(after.max.distanceTo(before.max)).toBeLessThan(0.02)
  })

  it('has tires and other parts that glow only while its power is ready', () => {
    const glowing = (ready: boolean) => {
      light.setReady(ready)
      for (let time = 0; time < 1; time += 0.05) light.live(time, 99)
      return meshes(light.group).filter(({ material: m }) => m instanceof MeshPhongMaterial && m.emissive.b * m.emissiveIntensity > 0.1)
    }
    expect(glowing(false)).toHaveLength(0)
    expect(glowing(true).filter((m) => m.geometry.hasAttribute('lit'))).toHaveLength(2)
    expect(glowing(true).length).toBeGreaterThan(2)
    expect(glowing(false)).toHaveLength(0)
  })

  it('takes colors and moves without errors', () => {
    full.setColors(colors)
    full.roll(3)
    for (const t of [0, 0.3, 0.6, 1, 99]) full.live(t, t)
  })
})
