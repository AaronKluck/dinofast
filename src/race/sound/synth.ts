/** One layer of a sound. Times are in seconds, and pitches in Hertz. */
export interface Part {
  wave: OscillatorType | 'noise'
  /** The pitch slides from the first to the last. For noise, that is the pitch that is let through. */
  pitch: number[]
  lasts: number
  loud: number
  at?: number
  /** Seconds until it is as loud as it gets. */
  swell?: number
  /** The pitch goes up and down this often each second, and by how much. */
  wobble?: [often: number, much: number]
  /** The loudness goes up and down this often each second, which makes it rough. */
  growl?: number
  /** Takes away what is sharper than this. */
  dull?: number
  /** For noise: higher is more like a whistle. */
  narrow?: number
}

/** The recorded voice of an animal, as a layer of a sound. */
export interface Cry {
  /** The recording, as a `data:` address. */
  call: string
  loud: number
  /** Slower than 1 also makes it deeper. */
  speed?: number
  at?: number
}

export type Sound = (Part | Cry)[]

const SILENT = 0.0001

/** Noise to cut sounds out of, made once for each page. */
let hiss: AudioBuffer | undefined
export function noise(audio: BaseAudioContext): AudioBuffer {
  if (hiss) return hiss
  hiss = new AudioBuffer({ length: audio.sampleRate * 2, sampleRate: audio.sampleRate })
  const samples = hiss.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return hiss
}

/** Recordings take a moment to unpack, so that happens only once for each. */
const calls = new Map<string, Promise<AudioBuffer>>()
export function prepare(audio: BaseAudioContext, call: string): Promise<AudioBuffer> {
  const known = calls.get(call) ?? audio.decodeAudioData(unpack(call))
  calls.set(call, known)
  return known
}

function unpack(address: string): ArrayBuffer {
  return Uint8Array.from(atob(address.slice(address.indexOf(',') + 1)), (letter) => letter.charCodeAt(0)).buffer
}

/** Plays all layers of a sound. */
export function play(audio: BaseAudioContext, to: AudioNode, sound: Sound, when = audio.currentTime): void {
  for (const layer of sound) {
    const start = when + (layer.at ?? 0)
    if ('call' in layer) void playCry(audio, to, layer, start)
    else playPart(audio, to, layer, start)
  }
}

/** A call that is not unpacked yet starts a little late. */
async function playCry(audio: BaseAudioContext, to: AudioNode, { call, loud, speed = 1 }: Cry, start: number): Promise<void> {
  const source = new AudioBufferSourceNode(audio, { buffer: await prepare(audio, call), playbackRate: speed })
  source.connect(new GainNode(audio, { gain: loud })).connect(to)
  source.start(start)
}

function playPart(audio: BaseAudioContext, to: AudioNode, part: Part, start: number): void {
  const [source, pitch, out] = part.wave === 'noise' ? hissing(audio, part) : ringing(audio, part)
  const end = start + part.lasts
  slide(pitch, part.pitch, start, part.lasts)
  const loudness = new GainNode(audio, { gain: 0 })
  const swell = part.swell ?? 0.008
  loudness.gain.setValueAtTime(SILENT, start)
  loudness.gain.exponentialRampToValueAtTime(part.loud, start + swell)
  loudness.gain.setTargetAtTime(SILENT, start + Math.max(swell, part.lasts * 0.45), part.lasts * 0.15)
  out.connect(rough(audio, part, start)).connect(loudness).connect(to)
  if (part.wobble) shake(audio, pitch, part.wobble, start, end)
  source.start(start)
  source.stop(end)
}

type Source = [source: AudioScheduledSourceNode, pitch: AudioParam, out: AudioNode]

function hissing(audio: BaseAudioContext, { narrow = 1 }: Part): Source {
  const source = new AudioBufferSourceNode(audio, { buffer: noise(audio), loop: true })
  const filter = new BiquadFilterNode(audio, { type: 'bandpass', Q: narrow })
  source.connect(filter)
  return [source, filter.frequency, filter]
}

function ringing(audio: BaseAudioContext, { wave, dull = 6000 }: Part): Source {
  const source = new OscillatorNode(audio, { type: wave as OscillatorType })
  const filter = new BiquadFilterNode(audio, { type: 'lowpass', frequency: dull })
  source.connect(filter)
  return [source, source.frequency, filter]
}

function slide(param: AudioParam, values: number[], start: number, lasts: number): void {
  param.setValueAtTime(values[0], start)
  values.slice(1).forEach((value, i) => param.exponentialRampToValueAtTime(value, start + (lasts * (i + 1)) / (values.length - 1)))
}

function rough(audio: BaseAudioContext, { growl, lasts }: Part, start: number): AudioNode {
  const gain = new GainNode(audio)
  if (growl) shake(audio, gain.gain, [growl, 0.6], start, start + lasts)
  return gain
}

function shake(audio: BaseAudioContext, param: AudioParam, [often, much]: [number, number], start: number, end: number): void {
  const wave = new OscillatorNode(audio, { type: 'triangle', frequency: often })
  wave.connect(new GainNode(audio, { gain: much })).connect(param)
  wave.start(start)
  wave.stop(end)
}
