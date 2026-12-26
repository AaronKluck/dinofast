import { Mesh } from 'three'
import { matte } from '../../world/light'
import { noise } from '../../world/noise'
import type { Biome } from '../courses'
import { Flat } from './shape'
import { paintSurface, SURFACES } from './surfaces'

/** The size of the squares that the land is made of, of the pictures on it, and of all of it. */
const SQUARE = 14
const PICTURE = 12
const HALF = 300
const MIDDLE = { x: 10, z: -60 }

/** Flat land all around, with lighter and darker places so that it does not look the same everywhere. */
export function buildLand(biome: Biome, full: boolean): Mesh {
  const flat = new Flat()
  const [wide, small] = [noise(3, 55), noise(8, 17)]
  const across = Math.round((HALF * 2) / SQUARE) + 1
  for (let i = 0; i < across; i++) {
    for (let k = 0; k < across; k++) {
      const [x, z] = [MIDDLE.x - HALF + i * SQUARE, MIDDLE.z - HALF + k * SQUARE]
      const light = 0.62 + wide(x, z) * 0.42 + small(x, z) * 0.3
      flat.corner(x, 0, z, x / PICTURE, z / PICTURE, [light, light, light * 0.97])
      const n = i * across + k
      if (i + 1 < across && k + 1 < across) flat.square(n, n + 1, n + across, n + across + 1)
    }
  }
  const material = matte(full, '#ffffff', paintSurface(SURFACES[biome].land, full))
  material.vertexColors = true
  const mesh = new Mesh(flat.build(), withGlow(material, biome, full))
  mesh.receiveShadow = full
  return mesh
}

/** Adds what glows by itself, for places that have that. */
export function withGlow<M extends ReturnType<typeof matte>>(material: M, biome: Biome, full: boolean): M {
  const { glow } = SURFACES[biome]
  if (!glow) return material
  material.emissiveMap = paintSurface(glow, full)
  material.emissive.set('#ffffff')
  return material
}
