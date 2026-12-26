import { BufferAttribute, DoubleSide, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderTarget, type Group, type Texture, type WebGLRenderer } from 'three'
import { SUN } from '../../world/light'
import type { Track } from '../track'

/** Just above the road and its curbs, which are the highest things that lie on the ground. */
const HEIGHT = 0.075
/** How far shadows go beyond the road. Further out, bushes and trees hide the ground. */
const BEYOND = 22
const DARK = { color: '#140c1c', opacity: 0.55 }

/**
 * The shadows of everything that never moves, painted once from where the sun is. They can be seen from far
 * away and cost almost nothing, while live shadows only reach a few units around the player.
 */
export function buildShade(standing: Group, track: Track, renderer: WebGLRenderer, full: boolean): Mesh {
  const ground = groundUnder(track)
  const eye = lookFromSun(ground)
  const position = ground.getAttribute('position')
  const seen = Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i).project(eye))
  ground.setAttribute('uv', new BufferAttribute(new Float32Array(seen.flatMap(({ x, y }) => [(x + 1) / 2, (y + 1) / 2])), 2))
  const map = paintOutlines(standing, eye, renderer, full ? 2048 : 1024)
  const shade = new Mesh(ground, new MeshBasicMaterial({ ...DARK, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
  // Over the marks on the ground, and below puddles.
  shade.renderOrder = -0.4
  return shade
}

/** One big rectangle around the whole track. */
function groundUnder(track: Track): PlaneGeometry {
  const spots = Array.from({ length: Math.floor(track.length) }, (_, i) => track.at(i))
  const [xs, zs] = [spots.map(({ x }) => x), spots.map(({ z }) => z)]
  const [left, right, back, front] = [Math.min(...xs) - BEYOND, Math.max(...xs) + BEYOND, Math.min(...zs) - BEYOND, Math.max(...zs) + BEYOND]
  return new PlaneGeometry(right - left, front - back).rotateX(-Math.PI / 2).translate((left + right) / 2, HEIGHT, (back + front) / 2)
}

/** A camera at the sun that sees just this ground. */
function lookFromSun(ground: PlaneGeometry): OrthographicCamera {
  ground.computeBoundingBox()
  const middle = ground.boundingBox!.getCenter(new Vector3())
  const eye = new OrthographicCamera()
  eye.up.set(0, 0, -1)
  eye.position.copy(middle).addScaledVector(SUN, 300)
  eye.lookAt(middle)
  eye.updateMatrixWorld()
  const corners = ground.clone().applyMatrix4(eye.matrixWorldInverse)
  corners.computeBoundingBox()
  const { min, max } = corners.boundingBox!
  Object.assign(eye, { left: min.x, right: max.x, bottom: min.y, top: max.y, near: 1, far: 600 })
  eye.updateProjectionMatrix()
  return eye
}

/** Everything black that the sun shines on, and see-through where its light gets to the ground. */
function paintOutlines(standing: Group, eye: OrthographicCamera, renderer: WebGLRenderer, size: number): Texture {
  const target = new WebGLRenderTarget(size, size, { samples: 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, anisotropy: 8 })
  const scene = new Scene().add(standing)
  scene.overrideMaterial = new MeshBasicMaterial({ color: '#000000', side: DoubleSide })
  const alpha = renderer.getClearAlpha()
  renderer.setClearAlpha(0)
  renderer.setRenderTarget(target)
  renderer.render(scene, eye)
  renderer.setRenderTarget(null)
  renderer.setClearAlpha(alpha)
  return target.texture
}
