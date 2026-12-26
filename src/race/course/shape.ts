import { BufferAttribute, BufferGeometry } from 'three'

/** Collects corners and triangles for something flat on the ground. */
export class Flat {
  private readonly position: number[] = []
  private readonly uv: number[] = []
  private readonly color: number[] = []
  private readonly index: number[] = []

  get corners(): number {
    return this.position.length / 3
  }

  /** `color` is multiplied with the picture. Its last number is how much of it shows. */
  corner(x: number, y: number, z: number, u: number, v: number, [r, g, b, alpha = 1]: number[]): void {
    this.position.push(x, y, z)
    this.uv.push(u, v)
    this.color.push(r, g, b, alpha)
  }

  /** Two triangles between four corners: two on the left and right at the back, and two further on. */
  square(left: number, right: number, nextLeft: number, nextRight: number): void {
    this.index.push(left, right, nextLeft, right, nextRight, nextLeft)
  }

  build(): BufferGeometry {
    const shape = new BufferGeometry()
    const add = (name: string, numbers: number[], size: number) => shape.setAttribute(name, new BufferAttribute(new Float32Array(numbers), size))
    add('position', this.position, 3)
    add('normal', this.position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)
    add('uv', this.uv, 2)
    add('color', this.color, 4)
    return shape.setIndex(this.index)
  }
}
