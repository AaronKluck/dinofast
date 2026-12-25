import { Fog, NeutralToneMapping, PCFShadowMap, type DirectionalLight, type Scene, type Vector3, type WebGLRenderer } from 'three'
import { addLight } from '../world/light'
import { HAZE } from './course/horizon'

/** Sun, shadows and haze. The sun moves along with the player, because shadows only reach so far. */
export class Daylight {
  private readonly sun: DirectionalLight
  private readonly offset: Vector3

  constructor(scene: Scene, renderer: WebGLRenderer, full: boolean) {
    renderer.shadowMap.enabled = full
    renderer.shadowMap.type = PCFShadowMap
    renderer.toneMapping = NeutralToneMapping
    scene.fog = new Fog(HAZE, 45, 230)
    this.sun = addLight(scene, renderer, full, 11)
    this.offset = this.sun.position.clone()
  }

  follow({ x, z }: { x: number; z: number }): void {
    this.sun.target.position.set(x, 0, z)
    this.sun.position.copy(this.sun.target.position).add(this.offset)
  }
}
