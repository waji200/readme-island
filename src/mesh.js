// A very small 3D engine: convex shapes, one camera, one sun, SVG out.
// World units are plots. x runs down-right, y runs down-left, z runs up.

/** @typedef {[number, number, number]} Vec @typedef {{ points: Vec[], normal: Vec }} Face */

export const SCALE = 46
export const COS = Math.cos(Math.PI / 6)
export const SIN = 0.5
export const UP = 0.98
/** Points from the scene to the camera. */
export const VIEW = unit([1, 1, 0.82])

/** @param {Vec} p @returns {[number, number]} */
export const project = ([x, y, z]) => [(x - y) * COS * SCALE, ((x + y) * SIN - z * UP) * SCALE]

/** @param {Vec} v @returns {Vec} */
export function unit(v) {
  const n = Math.hypot(...v)
  return [v[0] / n, v[1] / n, v[2] / n]
}
/** @param {Vec} a @param {Vec} b */
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** @param {Vec[]} points @param {Vec} centre @returns {Face} */
export function face(points, centre) {
  const [a, b, c] = points
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  let normal = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]])
  // Shapes are convex, so a normal always points away from the middle.
  if (dot(normal, [a[0] - centre[0], a[1] - centre[1], a[2] - centre[2]]) < 0) normal = [-normal[0], -normal[1], -normal[2]]
  return { points, normal }
}

/** A shape between two outlines, one above the other. @param {Vec[]} bottom @param {Vec[]} top @returns {Face[]} */
export function loft(bottom, top) {
  const all = [...bottom, ...top]
  const centre = /** @type {Vec} */ ([0, 1, 2].map((i) => all.reduce((s, p) => s + p[i], 0) / all.length))
  const n = bottom.length
  const sides = bottom.map((p, i) => {
    const j = (i + 1) % n
    const quad = top.length === 1 ? [p, bottom[j], top[0]] : [p, bottom[j], top[j], top[i]]
    return face(quad, centre)
  })
  return top.length > 2 ? [...sides, face(top, centre)] : sides
}

/** @param {number} cx @param {number} cy @param {number} z @param {number} r @param {number} sides @param {number} [turn] @returns {Vec[]} */
export const ring = (cx, cy, z, r, sides, turn = 0) =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((i + turn) / sides) * Math.PI * 2
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]
  })

/** Centred on cx, cy. @param {number} cx @param {number} cy @param {number} z @param {number} w @param {number} d @param {number} h */
export function box(cx, cy, z, w, d, h) {
  const [x0, x1, y0, y1] = [cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2]
  /** @param {number} at @returns {Vec[]} */
  const outline = (at) => [[x0, y0, at], [x1, y0, at], [x1, y1, at], [x0, y1, at]]
  return loft(outline(z), outline(z + h))
}

/** @param {number} cx @param {number} cy @param {number} z @param {number} r0 @param {number} r1 @param {number} h @param {number} [sides] */
export const cone = (cx, cy, z, r0, r1, h, sides = 10) =>
  loft(ring(cx, cy, z, r0, sides, 0.5), r1 === 0 ? [[cx, cy, z + h]] : ring(cx, cy, z + h, r1, sides, 0.5))

/** A ridge along x or y. @param {number} cx @param {number} cy @param {number} z @param {number} w @param {number} d @param {number} h @param {'x' | 'y'} along @returns {Face[]} */
export function gable(cx, cy, z, w, d, h, along) {
  const [x0, x1, y0, y1] = [cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2]
  /** @type {Vec} */ const a = [x0, y0, z]
  /** @type {Vec} */ const b = [x1, y0, z]
  /** @type {Vec} */ const c = [x1, y1, z]
  /** @type {Vec} */ const e = [x0, y1, z]
  /** @type {[Vec, Vec]} */
  const ridge = along === 'x' ? [[x0, cy, z + h], [x1, cy, z + h]] : [[cx, y0, z + h], [cx, y1, z + h]]
  /** @type {Vec} */ const centre = [cx, cy, z + h / 3]
  const faces = along === 'x'
    ? [[a, b, ridge[1], ridge[0]], [c, e, ridge[0], ridge[1]], [b, c, ridge[1]], [e, a, ridge[0]]]
    : [[b, c, ridge[1], ridge[0]], [e, a, ridge[0], ridge[1]], [a, b, ridge[0]], [c, e, ridge[1]]]
  return faces.map((points) => face(points, centre))
}

/** A low-poly ball. @param {number} cx @param {number} cy @param {number} cz @param {number} r @param {number} [squash] @param {number} [turn] @returns {Face[]} */
export function ball(cx, cy, cz, r, squash = 1, turn = 0) {
  const t = (1 + Math.sqrt(5)) / 2
  const n = Math.hypot(1, t)
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  /** @type {Vec[]} */
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map(([x, y, z]) => [cx + ((x * c - y * s) / n) * r, cy + ((x * s + y * c) / n) * r, cz + (z / n) * r * squash])
  const triangles = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  return triangles.map((ids) => face(ids.map((i) => v[i]), [cx, cy, cz]))
}

/** One flat piece whose normal points the way you say. @param {Vec[]} points @param {Vec} [toward] @returns {Face} */
export function panel(points, toward = [0, 0, 1]) {
  const f = face(points, points[0])
  return dot(f.normal, toward) < 0 ? { points, normal: [-f.normal[0], -f.normal[1], -f.normal[2]] } : f
}

/** A box turned around its middle. @param {number} cx @param {number} cy @param {number} z @param {number} w @param {number} d @param {number} h @param {number} turn in radians */
export function turned(cx, cy, z, w, d, h, turn) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  /** @param {number} at @returns {Vec[]} */
  const outline = (at) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c, at])
  return loft(outline(z), outline(z + h))
}

/** A rounder ball: every triangle of ball() split in four. @param {number} cx @param {number} cy @param {number} cz @param {number} r @param {number} [squash] @param {number} [turn] @param {number} [bumps] @returns {Face[]} */
export function blob(cx, cy, cz, r, squash = 1, turn = 0, bumps = 0) {
  /** @param {Vec} p @returns {Vec} */
  const out = (p) => {
    const v = unit([p[0] - cx, p[1] - cy, (p[2] - cz) / squash])
    const k = r * (1 + bumps * Math.sin(v[0] * 7 + turn) * Math.cos(v[1] * 6 + v[2] * 5))
    return [cx + v[0] * k, cy + v[1] * k, cz + v[2] * k * squash]
  }
  /** @param {Vec} a @param {Vec} b @returns {Vec} */
  const mid = (a, b) => out([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2])
  return ball(cx, cy, cz, r, squash, turn).flatMap(({ points: [a, b, c] }) => {
    const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)]
    const [A, B, C] = [out(a), out(b), out(c)]
    return [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]].map((t) => face(t, [cx, cy, cz]))
  })
}

/** The outline around some points on a plane. @param {[number, number][]} points @returns {[number, number][]} */
export function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (/** @type {[number, number][]} */ list) => {
    /** @type {[number, number][]} */
    const h = []
    for (const q of list) {
      while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop()
      h.push(q)
    }
    return h.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}

/** @typedef {{ sun: Vec, light: string, shade: string, power: number, night: boolean }} Light */

/** @param {number} n */
export const round = (n) => Math.round(n * 10) / 10

/** Multiplies a colour by the light that falls on it. @param {string} colour @param {Light} light @param {number} amount */
export function tint(colour, light, amount) {
  const [base, lit, dark] = [colour, light.light, light.shade].map(channels)
  const k = Math.min(1, amount * light.power)
  return hex(base.map((c, i) => (c * (dark[i] + (lit[i] - dark[i]) * k)) / 255))
}
/** @param {string} a @param {string} b @param {number} t */
export const mix = (a, b, t) => hex(channels(a).map((c, i) => c + (channels(b)[i] - c) * t))
/** @param {number[]} rgb */
const hex = (rgb) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`
/** @param {string} text */
const channels = (text) => [1, 3, 5].map((i) => Number.parseInt(text.slice(i, i + 2), 16))
/** The same number for the same input, every time. @param {number} a @param {number} [b] */
export function noise(a, b = 0) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}
