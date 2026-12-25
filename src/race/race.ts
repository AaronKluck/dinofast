import { Fog, NeutralToneMapping, PCFShadowMap, Scene, Vector3, type DirectionalLight, type WebGLRenderer } from 'three'
import { RACERS } from '../racers'
import type { Colors } from '../racers/racer'
import { addLight } from '../world/light'
import { Actor } from './actor'
import { ChaseCamera } from './chase'
import { Controls } from './controls'
import { buildCourse } from './course/course'
import { HAZE } from './course/horizon'
import { losses, paces, remember } from './difficulty'
import { Dust } from './dust'
import { Field, LAPS } from './field'
import { hud } from './hud'
import { POWERS } from './powers'
import { JUNGLE, type Track } from './track'

/** Seconds from the first light to green. */
const COUNTDOWN = 3
/** The rules always move by this much, so that a race is the same on fast and slow devices. */
const TICK = 1 / 60
const RIVAL_COLORS: Colors[] = [
  { main: '#c93a20', dark: '#6e1720', belly: '#f7cf8a', car: '#f0a81a' },
  { main: '#1f78c8', dark: '#123f86', belly: '#cfeaf0', car: '#f28a13' },
  { main: '#7d46b8', dark: '#43207a', belly: '#f3cfe0', car: '#5fb52e' },
  { main: '#c98a2c', dark: '#5f3413', belly: '#f6e6bb', car: '#1f8f9c' },
]

/** The player is last, like in the field. Rivals take turns through the other racers. */
const LINE_UP = [...RIVAL_COLORS.map((colors, i) => ({ ...RACERS[(i + 1) % RACERS.length], colors })), RACERS[0]]

/** How many red lights are on, `go` for green, or nothing once the race is well on its way. */
function lightsAt(sinceGo: number): number | 'go' | undefined {
  if (sinceGo < 0) return Math.floor(sinceGo + COUNTDOWN) + 1
  return sinceGo <= 1 ? 'go' : undefined
}

/** Puts the rules, the picture and the buttons together. */
export class Race {
  private readonly scene = new Scene()
  private readonly chase = new ChaseCamera()
  private readonly dust = new Dust()
  private readonly controls: Controls
  private readonly sun: DirectionalLight
  private readonly sunOffset: Vector3
  /** In the same order as the entrants, so the player is last. */
  private readonly actors: Actor[]
  private field: Field
  private stage: 'start' | 'race' | 'finish' = 'start'
  private time = 0
  private startedAt = 0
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
    this.scene.add(buildCourse(track, full), this.dust.mesh)
    this.actors = LINE_UP.map((info) => new Actor(this.scene, info, info.colors, full))
    this.field = this.lineUp()
    this.controls = new Controls(renderer.domElement, hud.power, () => this.usePower())
    hud.go.onclick = hud.again.onclick = () => this.begin()
    this.setStage('start')
  }

  /** Lines up at the start and begins the countdown. */
  begin(): void {
    this.field = this.lineUp()
    this.startedAt = this.time + COUNTDOWN
    this.setStage('race')
    this.chase.reset(this.track, this.field.player.car)
  }

  /** Moves everything on by `dt` seconds and draws it. */
  step(dt: number, aspect: number): void {
    this.time += dt
    this.unspent += dt
    for (; this.unspent >= TICK; this.unspent -= TICK) this.tick()
    this.showCars(dt)
    this.showHud()
    const { car } = this.field.player
    if (this.stage === 'start') this.chase.admire(this.track, car, aspect, this.time)
    else this.chase.follow(this.track, car, aspect, dt)
    this.renderer.render(this.scene, this.chase.camera)
  }

  /** For looking around from the console. */
  get state() {
    const { field, stage, lap } = this
    return { stage, lap, place: field.place(field.player), player: field.player, field }
  }

  private get lap(): number {
    return Math.max(0, Math.floor(this.field.player.car.distance / this.track.length))
  }

  private lineUp(): Field {
    return new Field(this.track, paces(losses()), Math.floor(Math.random() * 1000), LINE_UP.map(({ id }) => POWERS[id]))
  }

  private tick(): void {
    if (this.stage === 'start' || this.time < this.startedAt) return
    this.field.tick(this.controls.steer, TICK)
    if (this.stage === 'race' && this.field.player.finished) this.finish(this.field.player.finished)
  }

  private finish(place: number): void {
    remember(place)
    hud.medal(place)
    this.setStage('finish')
  }

  private usePower(): void {
    if (this.stage === 'race' && this.time >= this.startedAt) this.field.usePower(this.field.player)
  }

  private setStage(stage: 'start' | 'race' | 'finish'): void {
    this.stage = stage
    hud.stage(stage)
  }

  private showCars(dt: number): void {
    const { entrants, player } = this.field
    this.actors.forEach((actor, i) => {
      actor.update(entrants[i], this.track, this.time)
      actor.hideUnlessNear(entrants[i], player, this.track.length)
    })
    this.dust.update(this.actors.flatMap((actor, i) => actor.dustPlaces(entrants[i])), dt)
    const { position } = this.actors[this.actors.length - 1]
    this.sun.position.copy(position).add(this.sunOffset)
    this.sun.target.position.copy(position)
  }

  private showHud(): void {
    const { field, stage } = this
    const { player } = field
    const since = this.time - this.startedAt
    hud.lights(stage === 'race' ? lightsAt(since) : undefined)
    hud.laps(this.lap, LAPS)
    hud.place(field.place(player))
    hud.charge(Math.min(1, player.sincePower / player.power.recharge), since > 0 && field.ready(player) && field.tempting(player))
    hud.steer(stage === 'race' ? this.controls.steer : 0)
  }
}
