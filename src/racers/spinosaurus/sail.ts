import { BufferAttribute, PlaneGeometry, type BufferGeometry } from 'three'
import { topOf, type Field } from '../../sculpt/fields'
import { TAIL } from './body'

/** How bright the sail is where it grows out of the back. It gets to 1 at its edge, so the paint job knows how high it is. */
const LOW = 0.6
/** Dark spines with bright skin between them, and dark blotches along the edge. */
export const SAIL_MARKS = /* glsl */ `{
  float up = (vShade - ${LOW}) / ${(1 - LOW).toFixed(1)};
  c = mix(uDark, uMain, smoothstep(0.02, 0.35, up));
  c = mix(c, vec3(1.0, 0.86, 0.35), 0.55 * smoothstep(0.35, 0.6, up) * (1.0 - smoothstep(0.6, 0.85, up)));
  c = mix(c, uDark, 0.8 * smoothstep(0.55, 0.8, sin(p.x * 21.0) * 0.5 + 0.5) * smoothstep(0.45, 0.95, up));
  c = mix(c, uDark, 0.6 * smoothstep(0.86, 0.97, sin(p.x * 63.0) * 0.5 + 0.5));
}`

/** The famous sail, on spines taller than a grown-up, and the fins that make the tail a paddle. */
export const sails = (body: Field, full: boolean): BufferGeometry[] => [
  blade([0.6, -1.02], (x) => topOf(body, x, 3) - 0.05, (u) => 0.95 * Math.sin(Math.PI * u ** 0.8) ** 0.75, full),
  blade([-1.15, TAIL[3][0] - 0.12], () => TAIL[2][1], (u) => 0.42 * Math.sin(Math.PI * u ** 0.8) ** 0.8, full),
  blade([-1.25, TAIL[3][0] - 0.12], () => TAIL[2][1], (u) => -0.3 * Math.sin(Math.PI * u ** 0.8) ** 0.8, full),
]

/** A thin fin that stands on a line from front to back. Its edge is a bit wavy, with a spine at every tip. */
function blade([from, to]: [number, number], base: (x: number) => number, tall: (u: number) => number, full: boolean): BufferGeometry {
  const shape = new PlaneGeometry(1, 1, full ? 60 : 22, full ? 14 : 6)
  const p = shape.getAttribute('position')
  const shade = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    // Up one side and down the other.
    const [u, over] = [p.getX(i) + 0.5, p.getY(i) * 2]
    const up = 1 - Math.abs(over)
    const x = from + (to - from) * u
    p.setXYZ(i, x, base(x) + up * tall(u) * (0.96 + 0.04 * Math.sin(x * 63)), Math.sign(over) * 0.035 * Math.sqrt(1 - up))
    shade[i] = LOW + (1 - LOW) * up
  }
  shape.deleteAttribute('uv')
  shape.computeVertexNormals()
  return shape.setAttribute('shade', new BufferAttribute(shade, 1))
}
