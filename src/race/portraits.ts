import { Color, Fog, PerspectiveCamera, Scene, type WebGLRenderer } from 'three'
import { RACERS, type RacerInfo } from '../racers'
import { all } from '../world/detail'
import { addLight } from '../world/light'
import { SURFACES } from './course/surfaces'

const SIZE = 256

/** Makes a picture of every racer, in the order of `RACERS`, for buttons. That is slow, so `show` gets each one as soon as it is there. Changes the size of the renderer. */
export async function takePortraits(renderer: WebGLRenderer, full: boolean, show: (picture: string, index: number) => Promise<void>): Promise<string[]> {
  const scene = new Scene()
  scene.background = new Color('#d9efc9')
  // Nothing is far enough away to fade, but with the same fog as the race, the graphics card has less to prepare.
  scene.fog = new Fog(SURFACES.jungle.haze, 45, 230)
  const sun = addLight(scene, renderer, all(full))
  const camera = new PerspectiveCamera(28, 1, 0.3, 50)
  camera.position.set(5.6, 3.1, 4)
  camera.lookAt(0.45, 1.75, 0)
  renderer.setSize(SIZE, SIZE, false)
  const pictures: string[] = []
  for (const racer of RACERS) {
    pictures.push(takePortrait(renderer, scene, camera, racer, full))
    await show(pictures.at(-1)!, pictures.length - 1)
  }
  sun.dispose()
  return pictures
}

function takePortrait(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, info: RacerInfo, full: boolean): string {
  const racer = info.build(full)
  racer.setColors(info.colors)
  racer.live(0, 99)
  scene.add(racer.group)
  renderer.render(scene, camera)
  scene.remove(racer.group)
  return renderer.domElement.toDataURL()
}
