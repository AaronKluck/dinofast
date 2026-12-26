import { WebGLRenderer } from 'three'
import { fillScreen } from './fullscreen'
import { Race } from './race/race'
import { SpeedMeter } from './speed'
import { chooseDetail, nameOf } from './world/detail'

/** Add ?light, ?full or the names of parts, such as ?shadows&sharp, to the address to choose how much detail to draw, and ?speed to see how fast it runs. */
const asked = new URLSearchParams(location.search)
const detail = chooseDetail(asked, !/Android|Silk/.test(navigator.userAgent))

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!
const renderer = new WebGLRenderer({ canvas, antialias: true })
const race = new Race(renderer, detail)

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, detail.sharp ? 2 : 1.25))
  renderer.setSize(innerWidth, innerHeight, false)
}
addEventListener('resize', resize)
resize()
fillScreen()

const step = (dt: number) => race.step(dt, innerWidth / innerHeight)
const meter = asked.has('speed') ? new SpeedMeter(race, renderer, nameOf(detail)) : undefined
let last = performance.now()
renderer.setAnimationLoop((time) => {
  const [gap, began] = [time - last, performance.now()]
  step(Math.min(0.1, Math.max(0, gap / 1000)))
  meter?.frame(gap, performance.now() - began)
  last = time
})
document.body.classList.add('ready')

/** For looking around from the console, where an unattended page hardly draws by itself. */
Object.assign(window, { game: { race, step, renderer, meter } })
