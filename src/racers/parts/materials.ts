import { Color, MeshPhongMaterial, MeshPhysicalMaterial } from 'three'

export type Plain = MeshPhysicalMaterial | MeshPhongMaterial

/** A part with one color, such as a tooth or a hub. The light version has no reflections. */
export function plain(full: boolean, color: string, roughness: number, metalness = 0): Plain {
  if (full) return new MeshPhysicalMaterial({ color, roughness, metalness })
  // Metal is mostly reflections. Without them, darker paint with a strong highlight comes closest.
  const shown = new Color(color).multiplyScalar(metalness ? 0.42 : 1)
  return new MeshPhongMaterial({ color: shown, shininess: (1 - roughness) * 110 + 2, specular: metalness ? '#d0d4da' : '#262626' })
}

/** For parts that each have their own color from `tint`, joined into one mesh. */
export function tinted(full: boolean, roughness: number): Plain {
  const material = plain(full, '#ffffff', roughness)
  material.vertexColors = true
  // Pale parts glow, and dark ones do not.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= smoothstep(0.3, 0.6, dot(vColor.rgb, vec3(0.333)));')
  }
  return material
}

/** Black, but it can glow between the knobs. Its shapes need a `lit` attribute: 1 where it glows, and 0 where it does not. */
function rubber(full: boolean): Plain {
  const material = plain(full, '#2b2724', 0.92)
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float lit; varying float vLit;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;')
    shader.fragmentShader = `varying float vLit;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vLit;')
  }
  return material
}

/** What every car is made of. `paint` gets its color from the racer's colors. */
export const carMaterials = (full: boolean) => ({
  paint: plain(full, '#ffffff', 0.32, 0.1),
  chrome: plain(full, '#c9ced6', 0.18, 1),
  steel: plain(full, '#6d737d', 0.42, 0.85),
  rubber: rubber(full),
})
export type CarMaterials = ReturnType<typeof carMaterials>
