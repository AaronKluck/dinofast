import {
  DirectionalLight,
  HemisphereLight,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  Vector3,
  type Scene,
  type Side,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Detail } from './detail'

/** Which way the sun is. */
export const SUN = new Vector3(4.5, 7.5, 5).normalize()

let reflections: Texture | undefined

/**
 * Sun and sky. `reach` is how far from the middle shadows go. Reflections light things up too, so with them the sky is darker.
 * Returns the sun, to move it along with what it shines on.
 */
export function addLight(scene: Scene, renderer: WebGLRenderer, { shadows, racers, scenery, sharp }: Detail, reach = 3.6): DirectionalLight {
  const sun = new DirectionalLight('#fff0d2', scenery ? 3.4 : 3.1)
  sun.position.copy(SUN).multiplyScalar(reach * 2.8)
  const rim = new DirectionalLight('#9fdcff', scenery ? 1.1 : 0.7)
  rim.position.set(-6, 3.5, -5)
  scene.add(sun, sun.target, rim, new HemisphereLight('#bfe6f2', '#8a5a36', scenery ? 0.75 : 2.3))
  if (shadows) castShadows(sun, reach, sharp ? 2048 : 1024)
  if (racers || scenery) {
    scene.environment = reflections ??= paintReflections(renderer)
    scene.environmentIntensity = scenery ? 0.42 : 0.2
  }
  return sun
}

export const paintReflections = (renderer: WebGLRenderer): Texture => new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture

function castShadows(sun: DirectionalLight, reach: number, size: number): void {
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(size)
  Object.assign(sun.shadow.camera, { left: -reach, bottom: -reach, right: reach, top: reach, near: 1, far: reach * 5.6 })
  Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.025, radius: 4 })
}

/** Dull material for scenery. */
export function matte(full: boolean, color: string, map: Texture | null = null, side?: Side): MeshStandardMaterial | MeshLambertMaterial {
  const look = { color, map, ...(side !== undefined && { side }) }
  return full ? new MeshStandardMaterial({ ...look, roughness: 0.95 }) : new MeshLambertMaterial(look)
}
