import { NeutralToneMapping, PCFShadowMap, Scene, WebGLRenderer, type Object3D } from 'three'
import { pulse, type Racer } from '../racers/racer'
import { all } from '../world/detail'
import { addLight } from '../world/light'
import { softShadow } from '../world/shadow'
import { buildIsland } from './island'
import { buildMenu, type Choice } from './menu'
import { Prey } from './prey'
import { Turntable } from './turntable'

/** One racer on its island. */
interface Stage {
  scene: Scene
  racer: Racer
  /** What the power leaves on the road. */
  leftover?: Object3D
  /** Others to jump on, for racers that do. */
  prey?: Prey
}

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const picture = document.querySelector<HTMLElement>('#picture')!
const cost = document.querySelector<HTMLElement>('#cost')!
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
renderer.toneMapping = NeutralToneMapping
const turntable = new Turntable(canvas, calm)

const stages = new Map<string, Stage>()
let showing: Stage
let now = 0
let powerAt = -9
/** Where the target of the power is, for racers that aim: every press picks the next one. */
const TARGETS = [-Math.PI / 2, Math.PI / 2, 0]
let presses = 0
/** Seconds until the power is ready again. */
const RECHARGE = 4

buildMenu((choice) => {
  showing = stageFor(choice)
  showing.racer.setColors(choice.colors)
})
document.querySelector<HTMLButtonElement>('#power')!.onclick = () => {
  powerAt = now
  presses++
}
document.body.classList.add('ready')

let last = performance.now()
let held = false
renderer.setAnimationLoop((time) => {
  if (!held) step(Math.min(0.1, Math.max(0, (time - last) / 1000)))
  last = time
})

function step(dt: number): void {
  now += dt
  showing.racer.setReady(now - powerAt > RECHARGE)
  showing.prey?.show(showing.racer, now, now - powerAt, presses)
  showing.racer.live(calm ? 0 : now, now - powerAt, TARGETS[presses % TARGETS.length])
  showLeftover(showing, now - powerAt)
  resize()
  turntable.update(now, showing.racer.height?.(now - powerAt) ?? 0, picture.getBoundingClientRect(), canvas.getBoundingClientRect())
  renderer.render(showing.scene, turntable.camera)
  const { triangles, calls } = renderer.info.render
  cost.textContent = `${triangles.toLocaleString()} triangles, ${calls} draw calls`
}

/** It spreads out where it lands, and dries up before the power is ready again. */
function showLeftover({ racer, leftover }: Stage, since: number): void {
  if (!racer.leaves || !leftover) return
  const size = pulse([racer.leaves.when, racer.leaves.when + 0.3], [RECHARGE - 0.6, RECHARGE], since)
  leftover.visible = size > 0
  leftover.scale.set(size, 1, size)
}

function resize(): void {
  const { clientWidth: wide, clientHeight: tall } = canvas
  const ratio = Math.min(devicePixelRatio, 2)
  if (canvas.width === Math.floor(wide * ratio) && canvas.height === Math.floor(tall * ratio)) return
  renderer.setPixelRatio(ratio)
  renderer.setSize(wide, tall, false)
}

/** Builds each version once, when it is first looked at. */
function stageFor({ racer: info, full }: Choice): Stage {
  const key = `${info.id} ${full}`
  const made = stages.get(key) ?? buildStage(info.build(full), full)
  stages.set(key, made)
  return made
}

function buildStage(racer: Racer, full: boolean): Stage {
  const scene = new Scene()
  addLight(scene, renderer, all(full))
  scene.add(racer.group, buildIsland(full))
  if (!full) scene.add(softShadow(racer.axles))
  const leftover = racer.leaves?.build()
  // The island ends before the place where it would land behind a moving car.
  leftover?.position.setX(-1.8)
  if (leftover) scene.add(leftover)
  return { scene, racer, leftover, prey: racer.setPrey && new Prey(scene, full) }
}

/** For looking around from the console. After `hold()`, time only moves with `step`. */
Object.assign(window, { viewer: { step, hold: (on = true) => (held = on), turn: turntable.turn.bind(turntable), cost: () => cost.textContent } })
