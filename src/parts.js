// Pieces that several buildings share. All measured from the middle of a plot.
import { ball, blob, box, cone, gable, mix, panel, ring, loft } from './mesh.js'

/** @typedef {import('./brush.js').Brush} Brush @typedef {import('./mesh.js').Vec} Vec */

export const WALL = '#fff1dc'
export const STONE = '#cbc4be'
export const DARK = '#4a4f63'
export const WOOD = '#a9744f'
export const LEAF = '#63ac5c'
export const GLOW = '#ffd45e'
export const GLASS = '#6d94b5'

/** @param {number} a0 @param {number} a1 @param {number} b0 @param {number} b1 @returns {[number, number][]} */
export const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]
/** @param {number} a @param {number} b @param {number} r @param {number} [n] @returns {[number, number][]} */
export const disc = (a, b, r, n = 14) => Array.from({ length: n }, (_, i) => [a + Math.cos((i / n) * Math.PI * 2) * r, b + Math.sin((i / n) * Math.PI * 2) * r])

/** A window with a frame and a sill. @param {Brush} b @param {'x' | 'y'} side @param {number} out @param {number} along @param {number} up @param {number} [w] @param {number} [h] */
export function pane(b, side, out, along, up, w = 0.12, h = 0.14) {
  const lit = b.light.night
  b.flat(side, out + 0.004, [
    { points: rect(along - w / 2 - 0.018, along + w / 2 + 0.018, up - 0.025, up + h + 0.018), colour: '#ffffff' },
    { points: rect(along - w / 2, along - 0.006, up, up + h), colour: lit ? GLOW : GLASS, glow: lit },
    { points: rect(along + 0.006, along + w / 2, up, up + h), colour: lit ? GLOW : mix(GLASS, '#ffffff', 0.18), glow: lit },
  ])
}

/** @param {Brush} b @param {'x' | 'y'} side @param {number} out @param {number} along @param {number} [w] @param {number} [h] @param {string} [colour] */
export function door(b, side, out, along, w = 0.13, h = 0.24, colour = WOOD) {
  b.flat(side, out + 0.004, [
    { points: rect(along - w / 2 - 0.018, along + w / 2 + 0.018, 0, h + 0.018), colour: '#ffffff' },
    { points: rect(along - w / 2, along + w / 2, 0, h), colour },
    { points: rect(along + w / 2 - 0.035, along + w / 2 - 0.018, h * 0.42, h * 0.52), colour: GLOW },
  ])
}

/** A pitched roof with rows of tiles and a gable wall under it.
 * @param {Brush} b @param {number} x @param {number} y @param {number} z @param {number} w @param {number} d @param {number} h @param {'x' | 'y'} along @param {string} colour @param {{ over?: number, wall?: string, rows?: number }} [options] */
export function roof(b, x, y, z, w, d, h, along, colour, { over = 0.06, wall = WALL, rows = 4 } = {}) {
  b.solid(gable(x, y, z, w, d, h, along), wall)
  const [long, half] = along === 'x' ? [w / 2 + over, d / 2] : [d / 2 + over, w / 2]
  const rise = h / half
  /** @param {number} a along the ridge @param {number} out from the ridge @param {number} lift @returns {Vec} */
  const p = (a, out, lift = 0.02) => (along === 'x' ? [x + a, y + out, z + h - Math.abs(out) * rise + lift] : [x + out, y + a, z + h - Math.abs(out) * rise + lift])
  for (const side of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const [o0, o1] = [(i / rows) * (half + over) * side, ((i + 1) / rows) * (half + over) * side]
      b.solid([panel([p(-long, o0), p(long, o0), p(long, o1), p(-long, o1)])], i % 2 ? mix(colour, '#ffffff', 0.09) : colour, { cast: i === rows - 1 })
    }
  }
  // The thickness you see at the open end.
  const edge = mix(colour, '#3a2a3a', 0.25)
  const end = (/** @type {number} */ s) => panel([p(long, 0), p(long, (half + over) * s), p(long, (half + over) * s, -0.02), p(long, 0, -0.02)], along === 'x' ? [1, 0, 0] : [0, 1, 0])
  b.solid([end(1), end(-1)], edge, { cast: false })
}

/** A pointed roof in rings. @param {Brush} b @param {number} x @param {number} y @param {number} z @param {number} r @param {number} h @param {string} colour @param {number} [sides] @param {number} [rows] */
export function spire(b, x, y, z, r, h, colour, sides = 12, rows = 4) {
  for (let i = 0; i < rows; i++) {
    const [t0, t1] = [i / rows, (i + 1) / rows]
    b.solid(cone(x, y, z + h * t0, r * (1 - t0), i === rows - 1 ? 0 : r * (1 - t1), h / rows, sides), i % 2 ? mix(colour, '#ffffff', 0.1) : colour, { cast: i === 0 || i === rows - 1 })
  }
}

/** A round roof. @param {Brush} b @param {number} x @param {number} y @param {number} z @param {number} r @param {string} colour @param {number} [squash] @param {number} [sides] */
export function dome(b, x, y, z, r, colour, squash = 1, sides = 14) {
  const steps = 5
  for (let i = 0; i < steps; i++) {
    const [a0, a1] = [(i / steps) * (Math.PI / 2), ((i + 1) / steps) * (Math.PI / 2)]
    const top = i === steps - 1 ? 0 : Math.cos(a1) * r
    b.solid(cone(x, y, z + Math.sin(a0) * r * squash, Math.cos(a0) * r, top, (Math.sin(a1) - Math.sin(a0)) * r * squash, sides), colour)
  }
}

/** @param {Brush} b @param {number} x @param {number} y @param {number} z @param {number} h @param {string} colour @param {number} [delay] */
export function flag(b, x, y, z, h, colour, delay = 0) {
  b.line([x, y, z], [x, y, z + h], 0.018, DARK)
  b.move('sway', { at: [x, y, z + h], seconds: 1.6, delay }, () => b.flat('y', y, [{ points: [[x, z + h], [x + 0.2, z + h - 0.05], [x, z + h - 0.11]], colour }]))
}

/** @param {Brush} b @param {number} x @param {number} y @param {number} [h] */
export function lamp(b, x, y, h = 0.32) {
  b.solid(cone(x, y, 0, 0.014, 0.01, h, 5), DARK)
  b.solid(ball(x, y, h + 0.02, 0.034), b.light.night ? '#ffe9a0' : '#f6f0df', { glow: b.light.night, cast: false })
  b.halo([x, y, h + 0.02], 0.8)
}

/** @param {Brush} b @param {number} x @param {number} y @param {number} size @param {string} [colour] @param {number} [turn] */
export function tree(b, x, y, size, colour = LEAF, turn = 0) {
  b.solid(cone(x, y, 0, 0.045 * size, 0.03 * size, 0.24 * size, 6), WOOD)
  b.solid(blob(x + 0.06 * size, y - 0.07 * size, 0.36 * size, 0.17 * size, 0.95, turn + 1, 0.06), mix(colour, '#2f6b55', 0.18))
  b.solid(blob(x, y, 0.44 * size, 0.22 * size, 1.02, turn, 0.07), colour)
  b.solid(blob(x + 0.04 * size, y + 0.1 * size, 0.34 * size, 0.14 * size, 0.92, turn + 2, 0.06), mix(colour, '#ffffff', 0.08), { cast: false })
}

/** @param {Brush} b @param {number} x @param {number} y @param {number} size @param {boolean} [snow] */
export function pine(b, x, y, size, snow = false) {
  b.solid(cone(x, y, 0, 0.045 * size, 0.04 * size, 0.14 * size, 6), WOOD)
  const greens = ['#2f7a5b', '#378763', '#41946c', '#4da377']
  greens.forEach((g, i) => b.solid(cone(x, y, (0.1 + i * 0.15) * size, (0.24 - i * 0.045) * size, i === 3 ? 0 : 0.045 * size, 0.24 * size, 9), snow && i > 1 ? '#f4f8ff' : g, { cast: i === 0 || i === 3 }))
}

/** @param {Brush} b @param {number} x @param {number} y @param {string[]} colours @param {number} seed */
export function flowers(b, x, y, colours, seed) {
  b.bunch(() => { for (let i = 0; i < 5; i++) {
    const [a, r] = [i * 2.4 + seed * 6, 0.05 + i * 0.035]
    const [fx, fy] = [x + Math.cos(a) * r, y + Math.sin(a) * r]
    b.solid(cone(fx, fy, 0, 0.012, 0, 0.075, 4), LEAF, { cast: false })
    b.solid(ball(fx, fy, 0.085, 0.026, 0.8), colours[i % colours.length], { cast: false })
  } })
}

/** A wall around a plot, open at the corner you see. @param {Brush} b @param {number} r @param {string} [colour] */
export function fence(b, r, colour = '#ffffff') {
  b.bunch(() => { for (const [x0, y0, x1, y1] of [[-r, -r, r, -r], [-r, -r, -r, r], [-r, r, r, r], [r, -r, r, r]]) {
    const front = y0 === r || x0 === r
    for (let i = 0; i <= 5; i++) {
      if (front && i > 1 && i < 4 && y0 === r) continue
      b.solid(box(x0 + ((x1 - x0) * i) / 5, y0 + ((y1 - y0) * i) / 5, 0, 0.022, 0.022, 0.11), colour, { cast: false })
    }
    if (y0 === r) {
      b.line([x0, y0, 0.075], [x0 + 0.4 * r, y0, 0.075], 0.014, colour)
      b.line([x1 - 0.4 * r, y1, 0.075], [x1, y1, 0.075], 0.014, colour)
    } else b.line([x0, y0, 0.075], [x1, y1, 0.075], 0.014, colour)
  } })
}

/** A small person. @param {Brush} b @param {string} shirt @param {string} skin @param {string} hair */
export function person(b, shirt, skin, hair) {
  b.solid(cone(0, 0, 0, 0.034, 0.028, 0.06, 6), '#3d4666', { cast: false })
  b.solid(cone(0, 0, 0.055, 0.042, 0.022, 0.09, 7), shirt)
  b.solid(ball(0, 0, 0.175, 0.034), skin, { cast: false })
  b.solid(ball(-0.006, -0.006, 0.19, 0.034, 0.75), hair, { cast: false })
}

/** Half a barrel on its side, for barns and greenhouses. Runs along x. @param {number} y @param {number} z @param {number} w @param {number} d @param {number} h @param {number} [n] */
export function vault(y, z, w, d, h, n = 6) {
  const at = (/** @type {number} */ i) => [y - Math.cos((i / n) * Math.PI) * (d / 2), z + Math.sin((i / n) * Math.PI) * h]
  return Array.from({ length: n }, (_, i) => {
    const [[y0, z0], [y1, z1]] = [at(i), at(i + 1)]
    return panel([[-w / 2, y0, z0], [w / 2, y0, z0], [w / 2, y1, z1], [-w / 2, y1, z1]], [0, (y0 + y1) / 2 - y, (z0 + z1) / 2 - z])
  })
}
/** The round end of a vault. @param {number} x @param {number} y @param {number} z @param {number} d @param {number} h @param {number} [n] */
export const arch = (x, y, z, d, h, n = 6) => [panel(Array.from({ length: n + 1 }, (_, i) => /** @type {Vec} */ ([x, y - Math.cos((i / n) * Math.PI) * (d / 2), z + Math.sin((i / n) * Math.PI) * h])), [1, 0, 0])]
export { ring, loft }
