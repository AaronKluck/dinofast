import { WebGLRenderer } from 'three'
import { Race } from './race/race'

/** Add ?light or ?full to the address to choose how much detail to draw. */
const asked = new URLSearchParams(location.search)
const full = asked.has('full') || !(asked.has('light') || /Android|Silk/.test(navigator.userAgent))

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const renderer = new WebGLRenderer({ canvas, antialias: true })
const race = new Race(renderer, full)

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, full ? 2 : 1.25))
  renderer.setSize(innerWidth, innerHeight, false)
}
addEventListener('resize', resize)
resize()

const step = (dt: number) => race.step(dt, innerWidth / innerHeight)
let last = performance.now()
renderer.setAnimationLoop((time) => {
  step(Math.min(0.1, Math.max(0, (time - last) / 1000)))
  last = time
})
document.body.classList.add('ready')

/** For looking around from the console, where an unattended page hardly draws by itself. */
Object.assign(window, { game: { race, step, renderer } })
