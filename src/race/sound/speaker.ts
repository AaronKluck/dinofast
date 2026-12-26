import { memory } from '../memory'
import * as CALLS from './calls'
import { Engine } from './engine'
import { Music } from './music'
import { soundOf, type SoundName } from './sounds'
import { play, prepare } from './synth'

const LOUD = 0.55

/** What browsers accept as a wish to hear something. Before that, pages have to be silent. */
const WISHES = ['pointerup', 'click', 'keydown'] as const

interface Running {
  audio: AudioContext
  /** Everything goes through here. */
  out: GainNode
  own: Engine
  other: Engine
  music: Music
}

/** Plays sounds, unless they are turned off. */
export class Speaker {
  private running?: Running
  private off = memory.read('muted') === 'yes'

  constructor() {
    for (const wish of WISHES) addEventListener(wish, () => this.wake(), { capture: true })
    // The race stops while nobody sees it, so the engines have to stop too.
    document.addEventListener('visibilitychange', () => (document.hidden ? this.running?.audio.suspend() : this.wake()))
  }

  get muted(): boolean {
    return this.off
  }

  set muted(off: boolean) {
    this.off = off
    memory.write('muted', off ? 'yes' : 'no')
    if (this.running) this.running.out.gain.setTargetAtTime(off ? 0 : LOUD, this.running.audio.currentTime, 0.02)
  }

  /** The engines of the player's car and of the one that is nearest to it. */
  get engines(): { own: Engine; other: Engine } | undefined {
    return this.running
  }

  get music(): Music | undefined {
    return this.running?.music
  }

  /** `loud` goes from 0 to 1, and `aside` from -1 (left) to 1 (right). */
  play(name: SoundName, { racer = '', loud = 1, aside = 0 } = {}): void {
    if (!this.running || this.off) return
    const { audio, out } = this.running
    const place = new StereoPannerNode(audio, { pan: aside })
    place.connect(new GainNode(audio, { gain: loud })).connect(out)
    play(audio, place, soundOf(name, racer))
  }

  private wake(): void {
    this.running ??= this.start()
    if (!document.hidden && this.running?.audio.state !== 'running') void this.running?.audio.resume()
  }

  private start(): Running | undefined {
    if (!('AudioContext' in window)) return undefined
    const audio = new AudioContext()
    const out = new GainNode(audio, { gain: this.off ? 0 : LOUD })
    // Keeps many sounds at once from getting too loud.
    out.connect(new DynamicsCompressorNode(audio, { threshold: -16, ratio: 6 })).connect(audio.destination)
    // One at a time, so that the picture does not stop.
    Object.values(CALLS).forEach((call, i) => setTimeout(() => prepare(call), 150 * i))
    return { audio, out, own: new Engine(audio, out), other: new Engine(audio, out), music: new Music(audio, out) }
  }
}
