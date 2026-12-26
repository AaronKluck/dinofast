import final from './music/final.mp3?inline'
import race from './music/race.mp3?inline'

/** Every tune has this many beats, and they belong together: beat 7 of one can follow beat 6 of the other. */
const BEATS = 200
/** Seconds that a recording has too much on both sides, so that it can repeat without a gap. */
const SPARE = 0.25
/** Stays below the engines and the dinosaurs. */
const LOUD = 0.3
/** Seconds in which a tune gets quiet, when another one takes over and when none does. */
const CUT = 0.005
const FADE = 0.25

/** The recordings are `data:` addresses. `beat` is in seconds. */
export const TUNES = {
  race: { recording: race, beat: 60 / 140 },
  final: { recording: final, beat: 60 / 155 },
}
export type Tune = keyof typeof TUNES

interface Playing {
  tune: Tune
  source: AudioBufferSourceNode
  loudness: GainNode
  /** When it started, and with which beat. */
  since: number
  from: number
}

/** When the next beat is, and which one. */
export function nextBeat(now: number, { tune, since, from }: Pick<Playing, 'tune' | 'since' | 'from'>): { at: number; beat: number } {
  const { beat } = TUNES[tune]
  const passed = Math.max(0, Math.ceil((now - since) / beat))
  return { at: since + passed * beat, beat: (from + passed) % BEATS }
}

/** Plays one tune at a time, over and over. */
export class Music {
  private readonly ready = new Map<Tune, AudioBuffer>()
  private playing?: Playing

  constructor(
    private readonly audio: AudioContext,
    private readonly to: AudioNode,
  ) {
    for (const tune of Object.keys(TUNES) as Tune[]) void this.prepare(tune)
  }

  /** Can be called all the time. Another tune takes over on a beat, and no tune means silence. */
  play(tune?: Tune): void {
    if (tune === this.playing?.tune) return
    if (!tune) return this.stop(this.audio.currentTime, FADE)
    const recording = this.ready.get(tune)
    if (!recording) return
    const { at, beat } = this.playing ? nextBeat(this.audio.currentTime, this.playing) : { at: this.audio.currentTime, beat: 0 }
    this.stop(at, CUT)
    this.playing = this.start(tune, recording, at, beat)
  }

  private async prepare(tune: Tune): Promise<void> {
    const { recording } = TUNES[tune]
    const packed = Uint8Array.from(atob(recording.slice(recording.indexOf(',') + 1)), (letter) => letter.charCodeAt(0))
    this.ready.set(tune, await this.audio.decodeAudioData(packed.buffer))
  }

  private start(tune: Tune, buffer: AudioBuffer, since: number, from: number): Playing {
    const { beat } = TUNES[tune]
    const source = new AudioBufferSourceNode(this.audio, { buffer, loop: true, loopStart: SPARE, loopEnd: SPARE + BEATS * beat })
    const loudness = new GainNode(this.audio, { gain: LOUD })
    source.connect(loudness).connect(this.to)
    source.start(since, SPARE + from * beat)
    return { tune, source, loudness, since, from }
  }

  private stop(at: number, fade: number): void {
    this.playing?.loudness.gain.setTargetAtTime(0, at, fade)
    this.playing?.source.stop(at + fade * 6)
    this.playing = undefined
  }
}
