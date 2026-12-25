import { Scene, type WebGLRenderer } from 'three'
import type { RacerInfo } from '../racers'
import { Cast, lineUp } from './cast'
import { ChaseCamera } from './chase'
import { Controls } from './controls'
import { buildCourse } from './course/course'
import { Daylight } from './daylight'
import { losses, paces, remember } from './difficulty'
import { Dust } from './dust'
import { Field, LAPS, type Entrant } from './field'
import { COUNTDOWN, hud } from './hud'
import { Picker } from './picker'
import { takePortraits } from './portraits'
import { begin } from './power'
import { POWERS } from './powers'
import { JUNGLE, type Track } from './track'

/** The rules always move by this much, so that a race is the same on fast and slow devices. */
const TICK = 1 / 60

/** Plays a power for someone who waits all alone. */
function showOff(player: Entrant, dt: number): void {
  player.sincePower += dt
  player.power.act(player, [])
}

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
  /** Who drives each car in the field. The player is last. */
  private racers: RacerInfo[] = []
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
    this.field = this.newField()
    this.controls = new Controls(renderer.domElement, hud.power, () => this.usePower())
    hud.go.onclick = hud.again.onclick = () => this.begin()
    hud.dinos.onclick = () => this.choose()
    this.setStage('start')
  }

  /** Goes back to picking a dino. */
  choose(): void {
    this.field = this.newField()
    this.setStage('start')
  }

  /** Lines up at the start and begins the countdown. */
  begin(): void {
    this.field = this.newField()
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
    const height = this.cast.height(this.picker.chosen, this.field.player)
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

  private newField(): Field {
    const [rivals, seed] = [paces(losses()), Math.floor(Math.random() * 1000)]
    this.racers = lineUp(this.picker.chosen, rivals.length, seed)
    return new Field(this.track, rivals, seed, this.racers.map(({ id }) => POWERS[id]))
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
    this.field = this.newField()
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
    if (this.stage === 'start') showOff(player, dt)
    this.dust.update(this.cast.update(this.field, this.racers, this.track, this.time), dt)
    // They would be in front of the camera.
    if (this.stage === 'start') this.cast.hideAllBut(this.picker.chosen)
    this.daylight.follow(this.track.beside(player.car.distance, player.car.side))
  }

  private showHud(): void {
    const { field, stage } = this
    const { player } = field
    const since = this.time - this.startedAt
    hud.lights(stage === 'race' ? since : Infinity)
    hud.laps(this.lap, LAPS)
    hud.place(field.place(player))
    const usable = field.canUse(player)
    hud.charge(Math.min(1, player.sincePower / player.power.recharge), usable, since > 0 && usable && field.tempting(player))
    hud.steer(stage === 'race' ? this.controls.steer : 0)
  }
}
