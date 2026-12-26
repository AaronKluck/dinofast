/** Smooth random numbers from 0 to 1 for places on a map, in blobs that are about `size` wide. The seed makes another map. */
export function noise(seed: number, size: number): (x: number, z: number) => number {
  const corner = (i: number, k: number) => Math.abs(Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453) % 1
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return (x, z) => {
    const [i, k] = [Math.floor(x / size), Math.floor(z / size)]
    const [u, v] = [smooth(x / size - i), smooth(z / size - k)]
    return mix(mix(corner(i, k), corner(i + 1, k), u), mix(corner(i, k + 1), corner(i + 1, k + 1), u), v)
  }
}
