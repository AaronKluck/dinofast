import { Scene, type WebGLRenderer } from 'three'
import { Cast, RIVALS } from './cast'
import { ChaseCamera } from './chase'
import { Controls } from './controls'
import { buildCourse } from './course/course'
import { Daylight } from './daylight'
import { losses, paces, remember } from './difficulty'
import { Dust } from './dust'
import { Field, LAPS } from './field'
import { COUNTDOWN, hud } from './hud'
import { Picker } from './picker'
import { takePortraits } from './portraits'
import { begin, isReady } from './power'
import { POWERS } from './powers'
import { JUNGLE, type Track } from './track'

/** The rules always move by this much, so that a race is the same on fast and slow devices. */
const TICK = 1 / 60

/** Puts the rules, the picture and the buttons together. */
export class Race {
  private readonly scene = new Scene()
  private readonly chase = new ChaseCamera()
  private readonly dust = new Dust()
  private readonly controls: Controls
  private readonly daylight: Daylight
  private readonly cast: Cast
  private readonly picker: Picker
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
    this.daylight = new Daylight(this.scene, renderer, full)
    this.scene.add(buildCourse(track, full), this.dust.mesh)
    this.cast = new Cast(this.scene, full)
    const pictures = takePortraits(renderer, full)
    this.picker = new Picker(hud.picker, pictures, () => this.showOff())
    hud.pictures(pictures)
    this.field = this.lineUp()
    this.controls = new Controls(renderer.domElement, hud.power, () => this.usePower())
    hud.go.onclick = hud.again.onclick = () => this.begin()
    hud.dinos.onclick = () => this.choose()
    this.setStage('start')
  }

  /** Goes back to picking a dino. */
  choose(): void {
    this.field = this.lineUp()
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
    const height = this.cast.height(this.field, this.picker.chosen.id)
    if (this.stage === 'start') this.chase.admire(this.track, car, height, aspect, this.time)
    else this.chase.follow(this.track, car, height, aspect, dt)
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
    return new Field(this.track, paces(losses()), Math.floor(Math.random() * 1000), [...RIVALS, this.picker.chosen].map(({ id }) => POWERS[id]))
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

  /** The dino that was just picked shows its power. */
  private showOff(): void {
    this.field = this.lineUp()
    begin(this.field.player)
    this.field.player.towards = Math.PI / 2
  }

  private setStage(stage: 'start' | 'race' | 'finish'): void {
    this.stage = stage
    hud.stage(stage)
    hud.dino(this.picker.chosen.id, this.field.player.power.automatic === true)
  }

  private showCars(dt: number): void {
    const { player } = this.field
    if (this.stage === 'start') player.sincePower += dt
    this.dust.update(this.cast.update(this.field, this.picker.chosen.id, this.track, this.time), dt)
    // They would be in front of the camera.
    if (this.stage === 'start') this.cast.hideRivals()
    this.daylight.follow(this.track.beside(player.car.distance, player.car.side))
  }

  private showHud(): void {
    const { field, stage } = this
    const { player } = field
    const since = this.time - this.startedAt
    hud.lights(stage === 'race' ? since : Infinity)
    hud.laps(this.lap, LAPS)
    hud.place(field.place(player))
    hud.charge(Math.min(1, player.sincePower / player.power.recharge), since > 0 && isReady(player) && field.tempting(player))
    hud.steer(stage === 'race' ? this.controls.steer : 0)
  }
}
