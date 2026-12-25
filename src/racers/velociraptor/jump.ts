import { MathUtils } from 'three'
import { ease, pulse } from '../racer'

/** What he and his car do at a moment of the pounce. */
export interface Moment {
  /** How far the car is above the ground. */
  height: number
  /** How much longer the spring is than when it is squeezed together. */
  spring: number
  /** How far the nose of the car is up, as an angle. */
  tilt: number
  /** From 0 to 1: how far he sneaks down, stretches out, and opens his mouth, and how strong the fire is. */
  crouch: number
  leap: number
  bite: number
  fire: number
}

/** When the spring's foot is on the other racer's head, in seconds since the power was used. */
export const ON_HEAD = [0.78, 0.92] as const
const [ON, OFF] = ON_HEAD
const [JUMPS, LANDS] = [0.32, 1.6]
/** How far the foot is above the ground when the car stands on its wheels. */
export const FOOT = 0.1
/** The lowest that the car gets above the other racer. Its wheels must not touch a frill or a sail. */
const LOWEST = 3.2
/** How far the spring gives way on the head. */
const GIVES = 0.35

/** Onto the head of the racer ahead, and off again even higher. `head` is how high that is. */
export function bounce(since: number, head: number): Moment {
  return {
    height: bounceHeight(since, head),
    spring: bounceSpring(since, head),
    tilt: 0.3 * pulse([0.32, 0.42], [0.46, 0.7], since) + 0.34 * pulse([0.94, 1.06], [1.1, 1.35], since) - 0.24 * pulse([1.2, 1.4], [1.5, 1.62], since),
    crouch: pulse([0, 0.24], [0.3, 0.42], since) + 0.9 * pulse([0.68, 0.85], [0.87, 0.98], since) + 0.8 * pulse([1.54, 1.66], [1.72, 2.05], since),
    leap: 0.7 * pulse([0.3, 0.45], [0.55, 0.78], since) + pulse([0.9, 1.05], [1.35, 1.65], since),
    bite: 0.5 * pulse([0.26, 0.4], [0.6, 0.76], since) + pulse([0.88, 1], [1.4, 1.6], since),
    fire: 0.45 * pulse([0.34, 0.42], [0.55, 0.7], since) + pulse([0.9, 1], [2.4, 2.75], since),
  }
}

/** How high the car is when the foot touches the head, before the spring gives way. */
const touching = (head: number): number => Math.max(LOWEST, head + 0.5) + GIVES

function bounceHeight(since: number, head: number): number {
  const top = touching(head)
  if (since < JUMPS) return 0
  if (since < ON) return hop((since - JUMPS) / (ON - JUMPS), 0, top, top + 0.4)
  if (since < OFF) return top - GIVES + GIVES * MathUtils.mapLinear(since, ON, OFF, -1, 1) ** 2
  if (since < LANDS) return hop((since - OFF) / (LANDS - OFF), top, 0, top + 0.7)
  return 0.16 * pulse([LANDS, 1.7], [1.7, 1.82], since)
}

/** The height of something thrown from one height to another by way of `peak`, while u goes from 0 to 1. */
function hop(u: number, from: number, to: number, peak: number): number {
  const [up, down] = [Math.sqrt(peak - from), Math.sqrt(peak - to)]
  return peak - (u * (up + down) - up) ** 2
}

/** Pushes off the ground, reaches for the head, stays on it, and wobbles after that. */
function bounceSpring(since: number, head: number): number {
  const height = bounceHeight(since, head)
  const reach = touching(head) + FOOT - head
  if (since >= ON && since < OFF) return height + FOOT - head
  if (since < ON) return ease(0.1, 0.26, since) * Math.min(FOOT + height, MathUtils.lerp(dangling(since - 0.38), reach, ease(0.5, 0.76, since)))
  const t = since - OFF
  const wobble = reach * (0.75 + 0.25 * Math.cos(t * 24) * Math.exp(-t * 3))
  return (1 - ease(1.2, 1.45, since)) * Math.min(FOOT + height, wobble)
}

/** The length of a loose spring, some time after it let go of the ground. */
function dangling(t: number): number {
  const after = Math.max(0, t)
  return 0.6 + 0.45 * Math.cos(after * 24) * Math.exp(-after * 3)
}

/** One jump over nobody in particular: up fast, down fast, and a small bounce. */
export function jump(since: number): Moment {
  const u = MathUtils.clamp(MathUtils.mapLinear(since, JUMPS, 1.3, -1, 1), -1, 1)
  const height = 3.3 * (1 - u ** 4) + 0.16 * pulse([1.3, 1.4], [1.4, 1.52], since)
  return {
    height,
    spring: pulse([0.1, 0.26], [0.95, 1.2], since) * Math.min(FOOT + height, dangling(since - 0.38)),
    tilt: 0.34 * pulse([0.32, 0.46], [0.5, 0.95], since) - 0.24 * pulse([0.7, 1.05], [1.18, 1.32], since),
    crouch: pulse([0, 0.24], [0.3, 0.42], since) + 0.8 * pulse([1.24, 1.36], [1.42, 1.75], since),
    leap: pulse([0.3, 0.5], [1.05, 1.35], since),
    bite: pulse([0.26, 0.42], [1.1, 1.3], since),
    fire: pulse([0.34, 0.44], [2.3, 2.7], since),
  }
}
