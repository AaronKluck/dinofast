import { Color, MathUtils } from 'three'
import type { Plain } from './materials'

/** The same for every racer, so that it always means the same. Nothing on the track has this color. */
const COLOR = new Color('#19e6ff')
/** How long it takes to come on or go off, and how long the flash at the start lasts, in seconds. */
const [SWITCH, FLASH] = [0.2, 0.5]

/** Shows that the power is ready, with light from the tires and from the parts that do the power. */
export class Glow {
  private ready = false
  private on = 0
  private flash = 0
  private last = 0
  /** The colors of the pale parts when they do not glow. */
  private readonly plain: Color[]

  /** Light turns pale parts white, so they take on its color as well. Do not change their colors after this. */
  constructor(
    private readonly dark: Plain[],
    private readonly pale: Plain[] = [],
  ) {
    this.plain = pale.map((part) => part.color.clone())
    for (const part of [...dark, ...pale]) part.emissive.copy(COLOR)
    this.live(0)
  }

  setReady(ready: boolean): void {
    if (ready && !this.ready) this.flash = 1
    this.ready = ready
  }

  live(time: number): void {
    const passed = MathUtils.clamp(time - this.last, 0, 0.1)
    this.last = time
    this.on = MathUtils.clamp(this.on + (this.ready ? passed : -passed) / SWITCH, 0, 1)
    this.flash = Math.max(0, this.flash - passed / FLASH)
    this.show(this.on * (0.75 + 0.25 * Math.sin(time * 5)), this.on * this.flash)
  }

  private show(steady: number, flash: number): void {
    for (const part of this.dark) part.emissiveIntensity = 0.9 * steady + flash
    this.pale.forEach((part, i) => {
      part.emissiveIntensity = 0.5 * steady + flash
      part.color.copy(this.plain[i]).lerp(COLOR, 0.75 * steady)
    })
  }
}
