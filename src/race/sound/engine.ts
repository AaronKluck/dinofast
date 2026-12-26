import { RULES } from '../driving'
import type { Entrant } from '../field'
import { isAloft } from '../power'
import { ROAD } from '../track'
import { noise } from './synth'

/** Seconds in which the engine follows a change. */
const LAG = 0.07

/** What wheels sound like on the road, on grass and in water: the pitch, and how loud. */
const ON = { road: [420, 0.09], grass: [900, 0.2], water: [1700, 0.3] }
const under = ({ car, depth }: Entrant): keyof typeof ON => (depth > 0 ? 'water' : Math.abs(car.side) > ROAD ? 'grass' : 'road')

/** The engine of one car, and its wheels on the ground. It never stops, but can be silent. */
export class Engine {
  private readonly low: OscillatorNode
  private readonly high: OscillatorNode
  /** Makes it putter. */
  private readonly beat: OscillatorNode
  private readonly tone: BiquadFilterNode
  private readonly motor: GainNode
  private readonly wheels: GainNode
  private readonly ground: BiquadFilterNode
  private readonly aside: StereoPannerNode

  constructor(
    private readonly audio: AudioContext,
    to: AudioNode,
  ) {
    this.low = new OscillatorNode(audio, { type: 'sawtooth' })
    this.high = new OscillatorNode(audio, { type: 'square' })
    this.beat = new OscillatorNode(audio, { type: 'triangle' })
    this.tone = new BiquadFilterNode(audio, { type: 'lowpass', Q: 1.5 })
    this.motor = new GainNode(audio, { gain: 0 })
    this.wheels = new GainNode(audio, { gain: 0 })
    this.ground = new BiquadFilterNode(audio, { type: 'bandpass', Q: 0.7 })
    this.aside = new StereoPannerNode(audio)
    this.connect(to)
  }

  /** `loud` goes from 0 to 1, and `aside` from -1 (left) to 1 (right). */
  update(entrant: Entrant, loud: number, aside = 0): void {
    const fast = entrant.car.speed / RULES.topSpeed
    const [hiss, much] = ON[under(entrant)]
    const flying = isAloft(entrant)
    const pitch = 58 + fast * 62 + (flying ? 26 : 0)
    this.follow(this.low.frequency, pitch)
    this.follow(this.high.frequency, pitch * 2.01)
    this.follow(this.beat.frequency, 9 + fast * 15)
    this.follow(this.tone.frequency, 340 + fast * 620)
    this.follow(this.motor.gain, loud * (0.1 + fast * 0.05))
    this.follow(this.ground.frequency, hiss)
    this.follow(this.wheels.gain, flying ? 0 : loud * fast * much)
    this.follow(this.aside.pan, aside)
  }

  silence(): void {
    this.follow(this.motor.gain, 0)
    this.follow(this.wheels.gain, 0)
  }

  private follow(param: AudioParam, value: number): void {
    param.setTargetAtTime(value, this.audio.currentTime, LAG)
  }

  private connect(to: AudioNode): void {
    const { audio, low, high, beat, tone, motor, wheels, ground, aside } = this
    const putter = new GainNode(audio, { gain: 0.65 })
    beat.connect(new GainNode(audio, { gain: 0.35 })).connect(putter.gain)
    low.connect(tone)
    high.connect(new GainNode(audio, { gain: 0.3 })).connect(tone)
    tone.connect(putter).connect(motor).connect(aside).connect(to)
    const hiss = new AudioBufferSourceNode(audio, { buffer: noise(audio), loop: true })
    hiss.connect(ground).connect(wheels).connect(aside)
    for (const source of [low, high, beat, hiss]) source.start()
  }
}
