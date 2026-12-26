import type { Car } from './driving'

/** How close two cars can get, measured between their middles, along and across the road. */
const LONG = 4.6
const WIDE = 2.4

/** Cars that touch slide apart sideways. If one drives into the back of the other, it has to slow down. */
export function bump(a: Car, b: Car): void {
  const long = LONG - Math.abs(a.distance - b.distance)
  const wide = WIDE - Math.abs(a.side - b.side)
  if (long <= 0 || wide <= 0) return
  const [left, right] = a.side < b.side ? [a, b] : [b, a]
  const [back, front] = a.distance < b.distance ? [a, b] : [b, a]
  slideApart(left, right, wide)
  if (long < wide) holdBack(back, front, long)
}

function slideApart(left: Car, right: Car, overlap: number): void {
  const push = Math.min(overlap, 0.1) / 2
  left.side -= push
  right.side += push
  // Neither can keep steering into the other.
  left.heading = Math.max(left.heading, 0.04)
  right.heading = Math.min(right.heading, -0.04)
}

function holdBack(back: Car, front: Car, overlap: number): void {
  back.speed = Math.min(back.speed, front.speed)
  back.distance -= Math.min(overlap, 0.05)
}
