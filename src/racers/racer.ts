import type { Group, Object3D } from 'three'

/** Any dino in its car. The race and the viewer only use what is here. x is forward, y is up, and the ground is at 0. */
export interface Racer {
  group: Group
  /** One entry for each pair of wheels, for shadows and dust. */
  axles: Axle[]
  setColors(colors: Colors): void
  /**
   * Says if the power can be used now. While it can, the racer glows, the same way for every racer.
   * Some powers need more than time: the Velociraptor also needs someone to jump over.
   */
  setReady(ready: boolean): void
  /** Turns the wheels to match a distance driven. */
  roll(distance: number): void
  /** How far it is above the ground at a moment of its power, for racers that can fly. `live` puts it there. */
  height?(sincePower: number): number
  /**
   * Says how high the head is that it bounces off during its power, above the ground, or undefined if there is none.
   * It may change a bit all the time. For racers that jump on others.
   */
  setPrey?(headHeight: number | undefined): void
  /** Something that the power leaves on the road, for racers that do. The race or the viewer puts it there. */
  leaves?: Leftover
  /**
   * Moves everything that moves by itself: breathing, tail, and the special power's animation.
   * `sincePower` is seconds since the power was used, and very large if it was not. Never moves `group` itself.
   * `towards` is where the target is, for powers that need one: 0 is straight behind, and PI / 2 is to the right.
   */
  live(time: number, sincePower: number, towards?: number): void
}

/** Such as a puddle. It lies on the ground around its own middle. */
export interface Leftover {
  build(): Object3D
  /** When it gets there, in seconds since the power was used, and how far from the middle of the car that is. */
  when: number
  x: number
}

/** A wheel's middle is at height r, and there is one on each side, z away from the center. */
export interface Axle {
  x: number
  z: number
  /** Radius and width of the wheels. */
  r: number
  w: number
}

export interface Colors {
  main: string
  dark: string
  belly: string
  car: string
}

/** Goes smoothly from 0 to 1 while t goes from a to b. */
export function ease(a: number, b: number, t: number): number {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** Goes smoothly from 0 to 1 during `rise`, and back to 0 during `fall`. */
export const pulse = (rise: [number, number], fall: [number, number], t: number): number => ease(...rise, t) * (1 - ease(...fall, t))
