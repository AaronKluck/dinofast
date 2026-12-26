import { NeutralToneMapping, PCFShadowMap, WebGLRenderer } from 'three'
import type { Detail } from '../world/detail'

/** What draws the pictures of the racers and the race. Both need the same settings, or the graphics card has to prepare everything twice. */
export function makeRenderer(canvas: HTMLCanvasElement, detail: Detail): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.shadowMap.enabled = detail.shadows
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = NeutralToneMapping
  return renderer
}
