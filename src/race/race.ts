import type { WebGLRenderer } from 'three'
import type { RacerInfo } from '../racers'
import type { Detail } from '../world/detail'
import { Cast, lineUp } from './cast'
import { ChaseCamera } from './chase'
import { Controls } from './controls'
import { losses, paces, remember } from './difficulty'
import { COUNTDOWN, Field, type Entrant } from './field'
import { hud } from './hud'
import { Menu } from './menu'
import { begin } from './power'
import { POWERS } from './powers'
import { Setting } from './setting'
import { Soundtrack } from './sound/soundtrack'
import type { Track } from './track'

/** The rules always move by this much, so that a race is the same on fast and slow devices. */
const TICK = 1 / 60

/** Plays a power for someone who waits all alone. */
function showOff(player: Entrant, dt: number): void {
  player.sincePower += dt
  player.power.act(player, [])
}

/** Puts the rules, the picture and the buttons together. */
export class Race {
  private readonly chase = new ChaseCamera()
  private readonly controls: Controls
  private readonly setting: Setting
  private readonly cast: Cast
  private readonly menu: Menu
  private readonly sound = new Soundtrack()
  private field!: Field
  /** Who drives each car in the field. The player is last. */
  private racers: RacerInfo[] = []
  private stage: 'start' | 'race' | 'finish' = 'start'
  private time = 0
  private startedAt = 0
  private unspent = 0

  constructor(
    private readonly renderer: WebGLRenderer,
    detail: Detail,
    pictures: string[],
  ) {
    this.setting = new Setting(renderer, detail)
    this.cast = new Cast(this.setting.scene, detail)
    this.menu = new Menu(pictures, () => this.showOff(), () => this.travel())
    this.travel()
    this.controls = new Controls(renderer.domElement, hud.power, () => this.usePower())
    hud.go.onclick = hud.again.onclick = () => this.begin()
    hud.leaving(() => this.choose())
    hud.next.onclick = () => this.goOn()
    hud.muting(this.sound.speaker)
    this.setStage('start')
  }

  /** Goes back to picking a dino and a course. A race that was left does not count as lost. */
  choose(): void {
    this.field = this.newField()
    this.setStage('start')
  }

  /** Races on the next course. */
  goOn(): void {
    this.menu.courses.pickNext()
    this.begin()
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
    hud.race(this.field, this.lap, this.sinceGo, this.stage === 'race' ? this.controls.steer : 0)
    const { field, racers, stage, sinceGo } = this
    this.sound.update({ field, racers, stage, sinceGo })
    const { car } = field.player
    const height = this.cast.height(this.menu.dinos.chosen, this.field.player)
    if (this.stage === 'start') this.chase.admire(this.track, car, height, aspect, this.time)
    else this.chase.follow(this.track, car, height + (field.hazard?.jolt?.(car, field.time) ?? 0), aspect, dt)
    this.renderer.render(this.setting.scene, this.chase.camera)
  }

  /** For looking around from the console. */
  get state() {
    const { field, stage, lap } = this
    return { stage, lap, place: field.place(field.player), player: field.player, field }
  }

  private get track(): Track {
    return this.menu.courses.chosen.track
  }

  /** Seconds since the lights turned green. Only a race waits for them. */
  private get sinceGo(): number {
    return this.stage === 'race' ? this.time - this.startedAt : Infinity
  }

  private get lap(): number {
    return Math.max(0, Math.floor(this.field.player.car.distance / this.track.length))
  }

  private newField(): Field {
    const [rivals, seed] = [paces(losses()), Math.floor(Math.random() * 1000)]
    this.racers = lineUp(this.menu.dinos.chosen, rivals.length, seed)
    return new Field(this.track, rivals, seed, this.racers.map(({ id }) => POWERS[id]), this.menu.courses.chosen.hazard)
  }

  /** Goes to the chosen course. */
  private travel(): void {
    this.setting.travel(this.menu.courses.chosen)
    hud.nextCourse(this.menu.courses.next.id)
    this.field = this.newField()
  }

  private tick(): void {
    if (this.stage === 'start' || this.sinceGo < 0) return
    this.field.tick(this.controls.steer, TICK)
    if (this.stage === 'race' && this.field.player.finished) this.finish(this.field.player.finished)
  }

  private finish(place: number): void {
    remember(place)
    hud.medal(place)
    this.setStage('finish')
  }

  private usePower(): void {
    if (this.stage === 'race' && this.sinceGo >= 0) this.field.usePower(this.field.player)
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
    hud.dino(this.menu.dinos.chosen.id, this.field.player.power.automatic === true)
  }

  private showCars(dt: number): void {
    const { car } = this.field.player
    if (this.stage === 'start') showOff(this.field.player, dt)
    const wheels = this.cast.update(this.field, this.racers, this.track, this.time)
    // They would be in front of the camera.
    if (this.stage === 'start') this.cast.hideAllBut(this.menu.dinos.chosen)
    this.setting.update(this.track.beside(car.distance, car.side), wheels, this.field.time, dt)
  }
}
