import { Color, MeshLambertMaterial, MeshPhysicalMaterial, Vector3, type Material, type WebGLProgramParametersWithUniforms } from 'three'
import type { Point } from '../../sculpt/fields'
import type { Colors } from '../racer'
import { scales } from './scales'
import { SKIN_BUMPS, SKIN_HEAD, SKIN_VERTEX, SKIN_VERTEX_HEAD, skinColor } from './skin.glsl'

/** The skin colors of one dino, shared by its body and jaw. Setting them repaints it. */
export class SkinPaint {
  readonly uniforms = { uMain: { value: new Color() }, uDark: { value: new Color() }, uBelly: { value: new Color() } }

  set(colors: Colors): void {
    this.uniforms.uMain.value.set(colors.main)
    this.uniforms.uDark.value.set(colors.dark)
    this.uniforms.uBelly.value.set(colors.belly)
  }
}

export interface SkinPart {
  /** A shader test for places inside the mouth: `p` is a place on the dino and `n` is which way the surface faces. */
  mouth: string
  /** Where the part's own zero point is on the dino, so that stripes match up. */
  offset?: Point
  /** Shader code that repaints some places: it may change the color `c`, and knows `p` and `n`. */
  marks?: string
}

/** Scaly, striped skin for a sculpted shape. */
export function skin(full: boolean, paint: SkinPaint, part: SkinPart): Material {
  const material = full ? new MeshPhysicalMaterial({ roughness: 0.7, specularIntensity: 0.7 }) : new MeshLambertMaterial()
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, paint.uniforms, {
      uScales: { value: scales() },
      uOffset: { value: new Vector3(...(part.offset ?? [0, 0, 0])) },
    })
    editVertices(shader)
    editPixels(shader, skinColor(part, full), full)
  }
  material.customProgramCacheKey = () => `skin ${full} ${part.mouth} ${part.marks}`
  return material
}

function editVertices(shader: WebGLProgramParametersWithUniforms): void {
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', `${SKIN_VERTEX_HEAD}\nvoid main() {`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SKIN_VERTEX}`)
}

function editPixels(shader: WebGLProgramParametersWithUniforms, color: string, bumps: boolean): void {
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `${SKIN_HEAD}\nvoid main() {`)
    .replace('#include <color_fragment>', color)
  if (bumps) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', SKIN_BUMPS)
}
