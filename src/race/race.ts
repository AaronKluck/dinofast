import { Fog, Group, NeutralToneMapping, PCFShadowMap, Scene, Vector3, WebGLRenderer, type DirectionalLight } from 'three'
import { RACERS } from '../racers'
import type { Racer } from '../racers/racer'
import { addLight } from '../world/light'
import { softShadow } from '../world/shadow'
import { ChaseCamera } from './chase'
import { Controls } from './controls'
import { buildCourse } from './course/course'
import { HAZE } from './course/horizon'
import { drive, newCar, RULES, steerWell, type Car } from './driving'
import { Dust } from './dust'
import { hud } from './hud'
import { JUNGLE, type Track } from './track'

const LAPS = 3
/** Seconds from the first light to green. */
const COUNTDOWN = 3
const RECHARGE = 6
/** The driving rules always move by this much, so that a race is the same on fast and slow devices. */
const TICK = 1 / 60

/** One dino racing around the track. */
export class Race {
  private readonly scene = new Scene()
  private readonly chase = new ChaseCamera()
  private readonly dust = new Dust()
  private readonly controls: Controls
  private readonly sun: DirectionalLight
  private readonly sunOffset: Vector3
  /** Holds the racer, so that it can lean and hop while its own animation plays. */
  private readonly rider = new Group()
  private readonly racer: Racer
  private car: Car = newCar(-5)
  private stage: 'start' | 'race' | 'finish' = 'start'
  private time = 0
  private startedAt = 0
  private powerAt = -99
  private unspent = 0

  constructor(
    private readonly renderer: WebGLRenderer,
    full: boolean,
    private readonly track: Track = JUNGLE,
  ) {
    renderer.shadowMap.enabled = full
    renderer.shadowMap.type = PCFShadowMap
    renderer.toneMapping = NeutralToneMapping
    this.sun = addLight(this.scene, renderer, full, 11)
    this.sunOffset = this.sun.position.clone()
    this.scene.fog = new Fog(HAZE, 60, 260)
    this.racer = RACERS[0].build(full)
    this.racer.setColors(RACERS[0].colors)
    this.rider.add(this.racer.group)
    this.rider.rotation.order = 'YXZ'
    if (!full) this.rider.add(softShadow(this.racer.axles))
    this.scene.add(buildCourse(track, full), this.rider, this.dust.mesh)
    this.controls = new Controls(renderer.domElement, hud.power, () => this.usePower())
    hud.go.onclick = hud.again.onclick = () => this.begin()
    this.setStage('start')
    this.chase.reset(track, this.car)
  }

  /** Lines up at the start and begins the countdown. */
  begin(): void {
    this.car = newCar(-5)
    this.startedAt = this.time + COUNTDOWN
    this.powerAt = -99
    this.setStage('race')
    this.chase.reset(this.track, this.car)
  }

  /** Moves everything on by `dt` seconds and draws it. */
  step(dt: number, aspect: number): void {
    this.time += dt
    this.unspent += dt
    for (; this.unspent >= TICK; this.unspent -= TICK) this.tick()
    this.showRacer(dt)
    this.showHud()
    if (this.stage === 'start') this.chase.admire(this.track, this.car, aspect, this.time)
    else this.chase.follow(this.track, this.car, aspect, dt)
    this.renderer.render(this.scene, this.chase.camera)
  }

  get state() {
    const { distance, side, speed } = this.car
    return { stage: this.stage, lap: this.lap, distance, side, speed }
  }

  private get lap(): number {
    return Math.max(0, Math.floor(this.car.distance / this.track.length))
  }

  private tick(): void {
    if (this.stage === 'start' || this.time < this.startedAt) return
    // After the finish, the dino keeps going around by itself.
    const steer = this.stage === 'race' ? this.controls.steer : steerWell(this.car, this.track)
    drive(this.car, steer, this.track, TICK)
    if (this.stage === 'race' && this.lap >= LAPS) this.setStage('finish')
  }

  private usePower(): void {
    if (this.stage !== 'race' || this.time < this.startedAt || this.time - this.powerAt < RECHARGE) return
    this.powerAt = this.time
  }

  private setStage(stage: 'start' | 'race' | 'finish'): void {
    this.stage = stage
    hud.stage(stage)
  }

  private showRacer(dt: number): void {
    const { car, rider, racer } = this
    const { x, z, angle } = this.track.beside(car.distance, car.side)
    const fast = car.speed / RULES.topSpeed
    const wobble = Math.exp(-car.sinceBump * 4) * Math.sin(car.sinceBump * 26)
    rider.position.set(x, 0.05 + Math.abs(Math.sin(car.distance * 0.9)) * 0.05 * fast, z)
    rider.rotation.set(car.heading * 0.12 * fast + wobble * 0.12, angle + car.heading, Math.sin(car.distance * 0.9) * 0.008 * fast)
    racer.roll(car.distance)
    racer.live(this.time, this.time - this.powerAt)
    this.sun.position.copy(rider.position).add(this.sunOffset)
    this.sun.target.position.copy(rider.position)
    this.showDust(fast, dt)
  }

  private showDust(fast: number, dt: number): void {
    this.rider.updateMatrixWorld()
    const { x, z, r } = this.racer.axles[0]
    this.dust.update([-z, z].map((side) => this.rider.localToWorld(new Vector3(x - r, 0, side))), fast, dt)
  }

  private showHud(): void {
    const since = this.time - this.startedAt
    hud.lights(this.stage !== 'race' || since > 1 ? undefined : since >= 0 ? 'go' : Math.floor(since + COUNTDOWN) + 1)
    hud.laps(this.lap, LAPS)
    hud.charge(Math.min(1, (this.time - this.powerAt) / RECHARGE))
    hud.steer(this.stage === 'race' ? this.controls.steer : 0)
  }
}
