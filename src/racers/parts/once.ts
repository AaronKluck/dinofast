import type { BufferGeometry } from 'three'

const made = new Map<string, BufferGeometry>()

/** Makes a shape the first time, and shares it after that. Sculpting is slow, and a race can have several of the same dino. */
export function once(name: string, make: () => BufferGeometry): BufferGeometry {
  const shape = made.get(name) ?? make()
  made.set(name, shape)
  return shape
}
