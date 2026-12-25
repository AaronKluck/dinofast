import { expect, it } from 'vitest'
import { ball, dent, melt, topOf } from './fields'
import { sculpt } from './sculpt'

const BOUNDS = { x: [-1.2, 1.2] as [number, number], y: [-1.2, 1.2] as [number, number], z: 1.2 }

it('puts every point of a ball on its surface, facing out', () => {
  const g = sculpt(ball([0, 0, 0], 1), BOUNDS, 0.1)
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')]
  for (let i = 0; i < p.count; i++) {
    expect(Math.hypot(p.getX(i), p.getY(i), p.getZ(i))).toBeCloseTo(1, 2)
    expect(p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0.99)
  }
})

it('makes a closed shape, with triangles that face out', () => {
  const g = sculpt(ball([0, 0, 0], 1), BOUNDS, 0.1)
  const [p, index] = [g.getAttribute('position'), g.index!]
  let volume = 0
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => index.getX(i + n)).map((v) => [p.getX(v), p.getY(v), p.getZ(v)])
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
  }
  expect(volume).toBeCloseTo((4 / 3) * Math.PI, 1)
})

it('fills the gap between melted shapes, and removes what is dented', () => {
  const [a, b] = [ball([-0.55, 0, 0], 0.5), ball([0.55, 0, 0], 0.5)]
  expect(melt(0.3, a, b)(0, 0, 0)).toBeLessThan(a(0, 0, 0))
  expect(dent(0.1, a, ball([-0.55, 0.5, 0], 0.2))(-0.55, 0.45, 0)).toBeGreaterThan(0)
})

it('finds the top of a shape', () => {
  expect(topOf(ball([0, 0, 0], 1), 0, 2)).toBeCloseTo(1, 1)
})
