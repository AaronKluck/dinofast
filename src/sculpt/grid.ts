import type { Field, Point } from './fields'

export interface Bounds {
  x: [number, number]
  y: [number, number]
  /** How far it reaches to each side. */
  z: number
}

/** Bounds from the lowest to the highest x and y. */
export const within = (x: [number, number], y: [number, number], z: number): Bounds => ({ x, y, z })

/** A field measured at evenly spaced points. The field must be the same on the left and the right. */
export class Grid {
  readonly nx: number
  readonly ny: number
  readonly nz: number
  private readonly origin: Point
  private readonly values: Float32Array

  constructor(field: Field, bounds: Bounds, readonly step: number) {
    const half = Math.ceil(bounds.z / step)
    this.nx = Math.ceil((bounds.x[1] - bounds.x[0]) / step) + 1
    this.ny = Math.ceil((bounds.y[1] - bounds.y[0]) / step) + 1
    this.nz = half * 2 + 1
    this.origin = [bounds.x[0], bounds.y[0], -half * step]
    this.values = new Float32Array(this.nx * this.ny * this.nz)
    this.measure(field, half)
  }

  index(i: number, j: number, k: number): number {
    return (k * this.ny + j) * this.nx + i
  }

  value(i: number, j: number, k: number): number {
    return this.values[this.index(i, j, k)]
  }

  point(i: number, j: number, k: number): Point {
    return [this.origin[0] + i * this.step, this.origin[1] + j * this.step, this.origin[2] + k * this.step]
  }

  /** Visits every cell, starting at `from` cells in from the edge. */
  eachCell(from: number, visit: (i: number, j: number, k: number) => void): void {
    for (let k = from; k < this.nz - 1; k++) {
      for (let j = from; j < this.ny - 1; j++) {
        for (let i = from; i < this.nx - 1; i++) visit(i, j, k)
      }
    }
  }

  /** Works out one side and copies it to the other. */
  private measure(field: Field, half: number): void {
    for (let k = half; k < this.nz; k++) {
      for (let j = 0; j < this.ny; j++) {
        for (let i = 0; i < this.nx; i++) {
          const value = field(...this.point(i, j, k))
          this.values[this.index(i, j, k)] = this.values[this.index(i, j, this.nz - 1 - k)] = value
        }
      }
    }
  }
}
