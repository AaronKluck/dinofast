import type { WebGLRenderer } from 'three'
import { COURSES } from './race/courses'
import type { Race } from './race/race'
import { wrap } from './race/track'

/** Milliseconds between two frames from which it is a late one. A smooth screen shows one every 16.7. */
const LATE = 25
/** After a longer pause than this, the page was hidden, which says nothing about its speed. */
const HIDDEN = 1000
/** How many races fit on the screen. */
const SHOWN = 6

/** Counts the frames of one race. */
export class Tally {
  private frames = 0
  private late = 0
  /** All in milliseconds. */
  private total = 0
  private worked = 0
  private second = { frames: 0, lasted: 0, at: 0 }
  private slowest = { fps: Infinity, at: 0 }

  constructor(private readonly name: string) {}

  /** `gap` is the time since the last frame, `work` is how much of it our own code took, and `at` is how far around the lap the player is. */
  add(gap: number, work: number, at: number): void {
    if (gap <= 0 || gap > HIDDEN) return
    this.frames++
    this.total += gap
    this.worked += work
    if (gap > LATE) this.late++
    this.addToSecond(gap, at)
  }

  get report(): string {
    if (!this.frames) return `${this.name}: …`
    const { frames, slowest } = this
    const fps = Math.round((frames * 1000) / this.total)
    const worst = slowest.fps < Infinity ? `, slowest second ${Math.round(slowest.fps)} at ${Math.round(slowest.at)} m` : ''
    const late = Math.round((this.late / frames) * 100)
    const script = (this.worked / frames).toFixed(1)
    return `${this.name}: ${fps} fps${worst}, ${late}% late, script ${script} ms`
  }

  private addToSecond(gap: number, at: number): void {
    const { second } = this
    if (!second.frames) second.at = at
    second.frames++
    second.lasted += gap
    if (second.lasted < 1000) return
    const fps = (second.frames * 1000) / second.lasted
    if (fps < this.slowest.fps) this.slowest = { fps, at: second.at }
    this.second = { frames: 0, lasted: 0, at: 0 }
  }
}

/** Shows how fast the game runs on this device, for every race since the page was opened. Add ?speed to the address to see it. */
export class SpeedMeter {
  private readonly box = document.createElement('pre')
  private readonly races: Tally[] = []
  private racing = false
  private shownAt = 0

  constructor(
    private readonly race: Race,
    private readonly renderer: WebGLRenderer,
    private readonly detail: string,
  ) {
    this.box.style.cssText = 'position:fixed;top:142px;left:20px;max-width:calc(100% - 40px);padding:8px 12px;border-radius:10px;background:#0d3b3ecc;color:#fff6df;font:13px/1.5 monospace;white-space:pre-wrap;pointer-events:none;z-index:2'
    document.body.append(this.box)
  }

  /** Call this after every frame, with times in milliseconds. */
  frame(gap: number, work: number): void {
    const { stage, player, field } = this.race.state
    const { track } = field
    const started = stage === 'race' && !this.racing
    this.racing = stage === 'race'
    if (started) this.races.push(new Tally(COURSES.find((course) => course.track === track)!.name))
    if (this.racing) this.races.at(-1)!.add(gap, work, wrap(player.car.distance, track.length))
    if (performance.now() - this.shownAt > 1000) this.show()
  }

  private show(): void {
    this.shownAt = performance.now()
    const reports = this.races.slice(-SHOWN).map(({ report }) => report)
    // Only one line while someone has to see the road.
    this.box.textContent = this.racing ? reports.at(-1)! : [this.device, ...reports].join('\n')
  }

  private get device(): string {
    const gl = this.renderer.getContext()
    const named = gl.getExtension('WEBGL_debug_renderer_info')
    const graphics = gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    const browser = /(Silk|Chrome|Firefox|Version)\/\d+/.exec(navigator.userAgent)?.[0]
    return `${this.detail}, ${gl.drawingBufferWidth}×${gl.drawingBufferHeight}, ${browser}, ${graphics}`
  }
}
