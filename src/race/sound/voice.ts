import { dice } from '../../world/random'

/** Samples for each second. Higher ones would only add hiss. */
export const RATE = 22050

/** How an animal calls. Rows of numbers are how something changes from the start of the call to its end. */
export interface Call {
  lasts: number
  /** How fast its vocal cords swing, in Hertz. */
  pitch: number[]
  loud: number[]
  /** How wide its mouth is open, from 0 to 1. */
  open: number[]
  /** How long its throat is, compared with a person. Bigger animals sound darker. */
  size: number
  /** How uneven its vocal cords swing, from 0 (a song) to 1 (a roar). */
  rough: number
  /** How much air rushes past them. */
  breath: number
  /** Its throat trembles this often each second, and this much. */
  tremble?: [often: number, much: number]
  /** How hard it pushes. More of this adds a harsh edge, which small speakers need for deep voices. */
  force: number
}

/** What the throat of a person lets through best, with a closed and with an open mouth, and how much of each. */
const THROAT = [{ closed: 300, open: 750, wide: 110, much: 1 }, { closed: 900, open: 1300, wide: 150, much: 0.8 }, { closed: 2200, open: 2600, wide: 260, much: 0.5 }, { closed: 3300, open: 3700, wide: 380, much: 0.35 }]
/** When the call comes back from the trees around, and how loud. */
const ECHOES = [[0.083, 0.26], [0.137, 0.2], [0.211, 0.15], [0.307, 0.1], [0.431, 0.06]]
const ECHOING = 0.55

/** The sound of a call, from -1 to 1. The same call always sounds the same. */
export function voice(call: Call): Float32Array<ArrayBuffer> {
  const dry = throat(cords(call), call)
  const count = dry.length
  for (let i = 0; i < count; i++) dry[i] = Math.tanh(dry[i] * call.force) * along(call.loud, i / count) * Math.min(1, i / (RATE * 0.006))
  return leveled(echoed(dry))
}

/** The value at a part of the way through a row of numbers. */
function along(row: number[], part: number): number {
  const at = Math.min(part, 0.9999) * (row.length - 1)
  const [i, t] = [Math.floor(at), at % 1]
  return row[i] + (row[i + 1] - row[i]) * t * t * (3 - 2 * t)
}

/** What comes from the vocal cords: a sharp push of air for each swing, no two alike, and a rush of air. */
function cords({ lasts, pitch, rough, breath, tremble = [1, 0] }: Call): Float32Array {
  const random = dice(Math.round(pitch[0] * 7 + lasts * 100))
  const samples = new Float32Array(Math.round(lasts * RATE))
  let [swing, push, hurry, odd] = [0, 1, 1, false]
  for (let i = 0; i < samples.length; i++) {
    swing += (along(pitch, i / samples.length) * hurry) / RATE
    if (swing >= 1) {
      swing -= 1
      odd = !odd
      // Every second swing is weaker, which adds a deeper voice below the first.
      push = (1 - rough * 0.65 * random()) * (odd ? 1 - rough * 0.55 : 1)
      hurry = 1 + rough * 0.34 * (random() - 0.5)
    }
    const air = (random() * 2 - 1) * breath * (0.35 + 0.65 * Math.exp(-4 * swing))
    const shaking = 1 - tremble[1] * (0.5 + 0.5 * Math.sin((i / RATE) * tremble[0] * Math.PI * 2))
    samples[i] = ((Math.exp(-7 * swing) - 0.14) * push + air) * shaking
  }
  return samples
}

/** Lets the sound ring in the throat, which changes as the mouth opens and closes. */
function throat(samples: Float32Array, { size, open }: Call): Float32Array {
  const out = new Float32Array(samples.length)
  for (const { closed, open: opened, wide, much } of THROAT) {
    const keep = Math.exp((-Math.PI * wide) / Math.sqrt(size) / RATE)
    let [last, before, turn] = [0, 0, 0]
    for (let i = 0; i < samples.length; i++) {
      if (i % 32 === 0) turn = 2 * keep * Math.cos((2 * Math.PI * (closed + (opened - closed) * along(open, i / samples.length))) / size / RATE)
      const now = samples[i] * (1 - keep) * 6 + turn * last - keep * keep * before
      before = last
      last = now
      out[i] += now * much
    }
  }
  return out
}

/** Each echo is duller than the one before. */
function echoed(dry: Float32Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(dry.length + Math.round(ECHOING * RATE))
  out.set(dry)
  ECHOES.forEach(([late, loud], n) => {
    const from = Math.round(late * RATE)
    let dull = 0
    for (let i = 0; i < dry.length && from + i < out.length; i++) {
      dull += (dry[i] - dull) / (2 + n)
      out[from + i] += dull * loud
    }
  })
  return out
}

/** As loud as it can be. It ends in silence, so that it does not click. */
function leveled(samples: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const most = samples.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
  const fade = RATE * 0.05
  return samples.map((sample, i) => (sample / most) * 0.95 * Math.min(1, (samples.length - 1 - i) / fade))
}
