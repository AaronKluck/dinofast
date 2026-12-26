import { Fog, NeutralToneMapping, PCFShadowMap, type DirectionalLight, type Scene, type Vector3, type WebGLRenderer } from 'three'
import type { Detail } from '../world/detail'
import { addLight } from '../world/light'
import { SURFACES } from './course/surfaces'

/** Sun, shadows and haze. The sun moves along with the player, because shadows only reach so far. */
export class Daylight {
  private readonly sun: DirectionalLight
  private readonly offset: Vector3
  private readonly fog = new Fog(SURFACES.jungle.haze, 45, 230)

  constructor(scene: Scene, renderer: WebGLRenderer, detail: Detail) {
    renderer.shadowMap.enabled = detail.shadows
    renderer.shadowMap.type = PCFShadowMap
    renderer.toneMapping = NeutralToneMapping
    scene.fog = this.fog
    this.sun = addLight(scene, renderer, detail, 11)
    this.offset = this.sun.position.clone()
  }

  /** Things far away fade into this color. */
  setHaze(color: string): void {
    this.fog.color.set(color)
  }

  follow({ x, z }: { x: number; z: number }): void {
    this.sun.target.position.set(x, 0, z)
    this.sun.position.copy(this.sun.target.position).add(this.offset)
  }
}
