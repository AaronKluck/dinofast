import { TorusGeometry, type BufferGeometry } from 'three'
import { lathe, rod, tint } from './shapes'

export const BARK = '#6b4426'
const [BARK_GAP, RING, SAWN, ROPE] = ['#452a17', '#8a5a2e', '#d9a765', '#d8bd84']

/** A tree trunk along z with sawn ends, for the `tinted` material. `half` is half its length. */
export function log(r: number, half: number, full: boolean): BufferGeometry[] {
  const outline = [[r * 0.94, -half], [r * 1.06, -half * 0.6], [r * 0.95, -half * 0.13], [r * 1.04, half * 0.5], [r * 0.96, half]]
  const bark = tint(lathe(outline, full ? 22 : 9), BARK, (x, y, z) => [BARK_GAP, 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 9 + y * 5)])
  return [bark, sawnEnd(r, -half, full), sawnEnd(r, half, full)].map((part) => part.rotateX(Math.PI / 2))
}

const sawnEnd = (r: number, at: number, full: boolean) =>
  tint(rod(r * 0.93, 0.012, full), SAWN, (x, _, z) => [RING, 0.5 + 0.5 * Math.sin((Math.hypot(x, z) / r) * 19)]).translate(0, at, 0)

/** Rope wound a few times around something along z. */
export const rope = (r: number, full: boolean): BufferGeometry[] =>
  [-0.035, 0, 0.035].map((z) => tint(new TorusGeometry(r, 0.021, full ? 8 : 3, full ? 24 : 9), ROPE).translate(0, 0, z))
