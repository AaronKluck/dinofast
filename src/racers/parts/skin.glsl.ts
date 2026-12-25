/** Shader code for the scaly, striped skin. `p` is a place on the dino and `n` is which way the surface faces there. */
export const SKIN_VERTEX_HEAD = /* glsl */ `
attribute float shade;
varying vec3 vSpot;
varying vec3 vOut;
varying float vShade;
uniform vec3 uOffset;
`

export const SKIN_VERTEX = 'vSpot = position + uOffset; vOut = normal; vShade = shade;'

export const SKIN_HEAD = /* glsl */ `
varying vec3 vSpot;
varying vec3 vOut;
varying float vShade;
uniform vec3 uMain, uDark, uBelly;
uniform sampler2D uScales;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/** How raised the skin is: 1 in the middle of a scale, 0 in the gaps. */
float scale(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= w.x + w.y + w.z;
  vec3 q = p * 1.7;
  return texture2D(uScales, q.zy).r * w.x + texture2D(uScales, q.xz).r * w.y + texture2D(uScales, q.xy).r * w.z;
}
/** The paint job: tiger stripes, dark back, pale belly. */
vec3 skin(vec3 p, vec3 n) {
  vec3 q = vec3(p.xy, abs(p.z));
  float broad = noise(q * 3.0), fine = noise(q * 13.0);
  float up = n.y + (broad - 0.5) * 0.5;
  vec3 c = mix(uMain, uDark, 0.55 * smoothstep(0.1, 1.0, up) + 0.22 * (fine - 0.5));
  float bands = sin(p.x * 11.0 + (broad - 0.5) * 6.0 + q.z * 2.5);
  c = mix(c, uDark * 0.55, 0.85 * smoothstep(0.25, 0.6, bands + up * 0.9 - 0.65));
  c = mix(c, uBelly, 0.92 * smoothstep(0.15, 0.6, -up));
  return c * (0.86 + 0.28 * fine);
}
`

/** Writes a number for a shader, where 1 has to be 1.0. */
export const glsl = (n: number): string => n.toFixed(3)

/** `mouth` is a test for places that are inside the mouth. The light version paints its gaps between scales darker, as it has no real bumps. */
export const skinColor = ({ mouth, marks = '' }: { mouth: string; marks?: string }, full: boolean): string => /* glsl */ `{
  vec3 p = vSpot, n = normalize(vOut);
  vec3 c = skin(p, n);
  ${marks}
  c *= mix(${full ? '0.8' : '0.55'}, 1.0, scale(p, n));
  if (${mouth}) c = vec3(0.42, 0.06, 0.07);
  diffuseColor.rgb = c * mix(${full ? '0.35' : '0.3'}, 1.0, vShade);
}`

/** Tilts the surface so that light catches the edges of the scales. */
export const SKIN_BUMPS = /* glsl */ `#include <normal_fragment_maps>
{
  vec3 p = vSpot, n = normalize(vOut), px = dFdx(p), py = dFdy(p);
  float h = scale(p, n);
  vec2 dh = 0.015 * vec2(scale(p + px, n) - h, scale(p + py, n) - h);
  vec3 ex = dFdx(-vViewPosition), ey = dFdy(-vViewPosition);
  vec3 r1 = cross(ey, normal), r2 = cross(normal, ex);
  float det = dot(ex, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
}`
