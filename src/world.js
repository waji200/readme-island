// The land itself: what is where, and how it is painted. The map is drawn by
// hand, because a good place to live is not random.
import { ball, blob, box, cone, loft, mix, noise, panel, turned } from './mesh.js'
import { DARK, GLOW, STONE, WALL, WOOD, disc, door, flag, flowers, pane, person, pine, rect, roof, tree } from './parts.js'

/** @typedef {import('./brush.js').Brush} Brush @typedef {import('./mesh.js').Vec} Vec @typedef {import('./mesh.js').Face} Face */
/** @typedef {{ plot: string, building: string, colour: string, name: string, url?: string }} Plot */

// . a plot   ^ a plot on the high ground   M mountain   ~ water   = rails   # station
const MAP = [
  'MMMM^^^..   ',
  'MMMM^^....  ',
  'MMMM^...... ',
  'MMMM======..',
  '^^^=~....=..',
  '^^.=.~~..=..',
  '^..=.~~..=..',
  '...=..~.#=..',
  '...=..~..=..',
  ' ..=======. ',
  ' .....~.... ',
  '  ....~...  ',
]
export const SIZE = 12
const LETTERS = 'ABCDEFGHIJKL'
const RISE = 0.42
export const COLOURS = /** @type {const} */ ({ coral: '#f4715c', marigold: '#f7b538', teal: '#2fb0a5', violet: '#8472e0', sky: '#4c97e8', rose: '#ef86a8' })

/** @param {number} col @param {number} row */
export const kind = (col, row) => MAP[row]?.[col] ?? ' '
/** @param {string} plot "C4" */
export const cell = (plot) => ({ col: LETTERS.indexOf(plot[0]), row: Number(plot.slice(1)) - 1 })
/** @param {number} col @param {number} row */
export const nameOf = (col, row) => `${LETTERS[col]}${row + 1}`
/** @param {number} col @param {number} row */
export const heightAt = (col, row) => (kind(col, row) === '^' ? RISE : 0)

/** Every plot that can hold a building. */
export const PLOTS = MAP.flatMap((line, row) => [...line].flatMap((k, col) => (k === '.' || k === '^' ? [nameOf(col, row)] : [])))

/** @param {string} plot @param {string[]} kinds */
const touches = (plot, kinds) => {
  const { col, row } = cell(plot)
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, r]) => kinds.includes(kind(col + c, row + r)))
}
/** @type {Record<string, { label: string, fits: (plot: string, taken: Set<string>) => boolean }>} */
export const AREAS = {
  any: { label: 'Anywhere', fits: () => true },
  water: { label: 'By the water', fits: (p) => touches(p, ['~']) },
  rails: { label: 'Next to the railway', fits: (p) => touches(p, ['=', '#']) },
  hill: { label: 'On the high ground', fits: (p) => heightAt(cell(p).col, cell(p).row) > 0 },
  edge: { label: 'On the edge, for the view', fits: (p) => touches(p, [' ']) },
  together: { label: 'Next to someone', fits: (p, taken) => { const { col, row } = cell(p); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, r]) => taken.has(nameOf(col + c, row + r))) } },
}

// ---------------------------------------------------------------- the ground

/** @param {number} col @param {number} row @returns {boolean} */
const solidAt = (col, row) => kind(col, row) !== ' '

/** Water with its shores. @param {Brush} b @param {number} col @param {number} row */
export function water(b, col, row) {
  if (kind(col, row) !== '~' && !isBridge(col, row)) return
  const [x, y] = [col + 0.5, row + 0.5]
  const flat = { cast: false }
  const shore = 0.13
  b.solid([panel([[col, row, -0.1], [col + 1, row, -0.1], [col + 1, row + 1, -0.1], [col, row + 1, -0.1]])], '#4fbbe2', flat)
  // Sand where the land meets the water.
  const dry = (/** @type {number} */ c, /** @type {number} */ r) => kind(c, r) !== ' ' && kind(c, r) !== '~' && !isBridge(c, r)
  if (dry(col - 1, row)) b.solid(box(col + shore / 2, y, -0.1, shore, 1, 0.05), '#ecd9a8', flat)
  if (dry(col, row - 1)) b.solid(box(x, row + shore / 2, -0.1, 1, shore, 0.05), '#ecd9a8', flat)
  b.ripple([x, y, -0.095], noise(col, row))
}
/** @param {number} col @param {number} row */
const isBridge = (col, row) => col === 6 && row === 9

/** The sides of the land: earth at the edge, cliffs under the high ground. @param {Brush} b @param {number} col @param {number} row */
export function sides(b, col, row) {
  const k = kind(col, row)
  if (k === ' ' || k === 'M' || k === '~' || isBridge(col, row)) return
  const h = heightAt(col, row)
  const grass = mix('#86c667', '#9ad57a', noise(col, row))
  for (const side of /** @type {const} */ (['x', 'y'])) {
    const [c, r] = side === 'x' ? [col + 1, row] : [col, row + 1]
    const next = kind(c, r)
    const low = next === ' ' ? -0.2 : next === '~' || isBridge(c, r) ? -0.1 : heightAt(c, r)
    if (low >= h) continue
    const wall = (/** @type {number} */ z0, /** @type {number} */ z1) => [panel(side === 'x' ? [[c, r, z0], [c, r + 1, z0], [c, r + 1, z1], [c, r, z1]] : [[c, r, z0], [c + 1, r, z0], [c + 1, r, z1], [c, r, z1]], side === 'x' ? [1, 0, 0] : [0, 1, 0])]
    b.solid(wall(low, h), h ? '#a98f86' : grass, { cast: false })
    if (!h) continue
    b.solid(wall(h - 0.12, h), mix(grass, '#bfe08c', 0.25), { cast: false })
    const start = side === 'x' ? row : col
    b.flat(side, (side === 'x' ? c : r) + 0.002, [0, 1, 2].map((i) => ({ points: disc(start + 0.2 + i * 0.3, 0.06 + noise(i, start) * 0.16, 0.05 + noise(start, i) * 0.03, 6), colour: '#bfa69a' })))
  }
}

/** Grass, with lighter patches. @param {Brush} b @param {number} col @param {number} row */
export function grass(b, col, row) {
  const k = kind(col, row)
  if (k === ' ' || k === 'M' || k === '~' || isBridge(col, row)) return
  // Four greens are enough, and equal ones can be painted together.
  const n = noise(col, row)
  const green = mix('#86c667', '#9ad57a', Math.floor(n * 4) / 3)
  const h = heightAt(col, row)
  b.solid([panel([[col, row, h], [col + 1, row, h], [col + 1, row + 1, h], [col, row + 1, h]])], h ? mix(green, '#bfe08c', 0.25) : green, { cast: false })
  if (k !== '.' && k !== '^') return
  const [x, y] = [col + 0.5, row + 0.5]
  b.flat('z', h + 0.002, [{ points: Array.from({ length: 7 }, (_, i) => /** @type {[number, number]} */ ([x - 0.1 + n * 0.2 + Math.cos(i * 0.9) * (0.2 + noise(i, n * 9) * 0.17), y + 0.1 - n * 0.2 + Math.sin(i * 0.9) * (0.18 + noise(n * 7, i) * 0.17)])), colour: mix(green, '#c4e58f', 0.32) }])
}

/** The stone bridge where the rails cross the stream. @param {Brush} b @param {number} col @param {number} row */
export function crossing(b, col, row) {
  if (!isBridge(col, row)) return
  const [x, y] = [col + 0.5, row + 0.5]
  b.solid(box(x, y - 0.27, -0.1, 1, 0.06, 0.16), '#d9b79c', { cast: false })
  b.solid(box(x, y, -0.1, 1, 0.5, 0.1), '#c49a80', { cast: false })
  b.solid(box(x, y + 0.27, -0.1, 1, 0.06, 0.16), '#d9b79c', { cast: false })
  b.flat('y', y + 0.302, [{ points: [[col + 0.2, -0.1], [col + 0.8, -0.1], [col + 0.7, 0], [col + 0.3, 0]], colour: '#2f7f9f' }])
}

/** Rails and sleepers. @param {Brush} b @param {number} col @param {number} row */
export function rails(b, col, row) {
  const [e, w, s, n] = [kind(col + 1, row), kind(col - 1, row), kind(col, row + 1), kind(col, row - 1)].map((k) => k === '=')
  const [x, y] = [col + 0.5, row + 0.5]
  /** @type {[number, number][]} */
  const ends = []
  if (w || (col === 4 && row === 3)) ends.push([col, y])
  if (n || (col === 3 && row === 4)) ends.push([x, row])
  if (e) ends.push([col + 1, y])
  if (s) ends.push([x, row + 1])
  const [p, q] = ends
  if (!p || !q) return
  const steps = 5
  const along = Math.atan2(q[1] - p[1], q[0] - p[0])
  const [nx, ny] = [-Math.sin(along) * 0.1, Math.cos(along) * 0.1]
  const wide = 0.24
  const [bx, by] = [(nx / 0.1) * wide, (ny / 0.1) * wide]
  b.solid([panel([[p[0] + bx, p[1] + by, 0.004], [q[0] + bx, q[1] + by, 0.004], [q[0] - bx, q[1] - by, 0.004], [p[0] - bx, p[1] - by, 0.004]])], '#c9b79c', { cast: false })
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps
    b.solid([panel([[-0.035, -0.17], [0.035, -0.17], [0.035, 0.17], [-0.035, 0.17]].map(([a, c]) => /** @type {Vec} */ ([p[0] + (q[0] - p[0]) * t + a * Math.cos(along) - c * Math.sin(along), p[1] + (q[1] - p[1]) * t + a * Math.sin(along) + c * Math.cos(along), 0.012])))], '#8a5f47', { cast: false })
  }
  for (const s of [-1, 1]) b.line([p[0] + nx * s, p[1] + ny * s, 0.03], [q[0] + nx * s, q[1] + ny * s, 0.03], 0.022, '#6f7488')
}

/** The rock below. Every plot gets its own tapering column. @param {Brush} b @param {boolean} [whole] also what the README never shows */
export function rock(b, whole = false) {
  const middle = SIZE / 2 - 0.5
  for (let sum = 0; sum <= 2 * (SIZE - 1); sum++) {
    for (let col = 0; col < SIZE; col++) {
      const row = sum - col
      if (row < 0 || row >= SIZE || !solidAt(col, row)) continue
      // Plots that something in front hides completely can be left out.
      if (!whole && solidAt(col + 1, row) && solidAt(col, row + 1) && solidAt(col + 1, row + 1) && solidAt(col + 2, row + 1) && solidAt(col + 1, row + 2)) continue
      const n = noise(col + 11, row + 5)
      const centre = Math.hypot(col - middle, row - middle)
      const deep = Math.max(0.7, 5.6 - centre * 0.68 + n * 1.3)
      const [x, y] = [col + 0.5, row + 0.5]
      b.solid(box(x, y, -0.5, 1, 1, 0.3), '#b98a63', { cast: false })
      const pull = 0.15
      let [tx, ty, size, z] = [x, y, 0.5, -0.5]
      const layers = 3
      for (let i = 1; i <= layers; i++) {
        const t = i / layers
        const [nx, ny] = [x + (middle - col) * pull * t * 1.2, y + (middle - row) * pull * t * 1.2]
        const next = 0.5 - (0.2 + n * 0.14) * t ** 1.4 - (i === layers ? 0.1 : 0)
        const low = -0.5 - deep * t
        /** @param {number} cx @param {number} cy @param {number} s @param {number} at @returns {Vec[]} */
        const square = (cx, cy, s, at) => [[cx - s, cy - s, at], [cx + s, cy - s, at], [cx + s, cy + s, at], [cx - s, cy + s, at]]
        b.solid(loft(square(nx, ny, next, low), square(tx, ty, size, z)), mix(['#a3796f', '#8d6a83', '#7b6494'][i - 1], '#b08a8a', n * 0.5), { cast: false })
        ;[tx, ty, size, z] = [nx, ny, next, low]
      }
      const out = !solidAt(col + 1, row) || !solidAt(col, row + 1)
      if (out && n > 0.6) crystal(b, x + 0.3, y + 0.3, -0.7 - n * 0.8, 0.12 + n * 0.08, n)
      if (out && n < 0.42) vine(b, !solidAt(col, row + 1) ? [x - 0.2 + n, row + 1.01, -0.1] : [col + 1.01, y - 0.2 + n, -0.1], 0.5 + n * 1.6)
    }
  }
}

/** @param {Brush} b @param {number} x @param {number} y @param {number} z @param {number} r @param {number} n */
function crystal(b, x, y, z, r, n) {
  const colour = n > 0.8 ? '#8ff0e0' : '#c9a6ff'
  b.halo([x, y, z], 1.5, n > 0.8 ? 'mint' : 'lilac')
  for (const [dx, dz, k] of [[0, 0, 1], [0.1, -0.05, 0.65], [-0.09, -0.03, 0.55]]) {
    b.solid([...cone(x + dx, y - dx, z + dz, r * 0.45 * k, 0, r * 1.5 * k, 5), ...cone(x + dx, y - dx, z + dz - r * 0.6 * k, 0.001, r * 0.45 * k, r * 0.6 * k, 5)], colour, { cast: false, glow: b.light.night })
  }
}
/** @param {Brush} b @param {Vec} at @param {number} length */
function vine(b, at, length) {
  b.move('sway', { at, seconds: 5, delay: length * 3, amount: 0.35 }, () => {
    b.line(at, [at[0], at[1], at[2] - length], 0.02, '#5d9a55')
    for (let i = 1; i < length * 7; i++) b.solid(ball(at[0] + (i % 2 ? 0.03 : -0.03), at[1] + (i % 2 ? -0.03 : 0.03), at[2] - i / 7, 0.04, 0.7, i), i % 3 ? '#6fb35c' : '#8bc96e', { cast: false })
  })
}

// ---------------------------------------------------------------- the mountain

/** @param {number} x @param {number} y */
function summit(x, y) {
  const peak = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ h, /** @type {number} */ r) => h * Math.max(0, 1 - Math.hypot(x - px, y - py) / r) ** 0.95
  const rough = (noise(Math.round(x * 2), Math.round(y * 2)) - 0.5) * 0.42
  const h = Math.max(peak(1.35, 1.35, 3.35, 2.5), peak(2.9, 2.7, 1.9, 1.75), peak(0.6, 2.7, 1.5, 1.5), peak(2.7, 0.5, 1.6, 1.5))
  const shoulder = Math.max(0, 1 - Math.hypot(x - 3.5, y - 3.5) / 0.95) > 0 ? 0.95 : 0
  return Math.max(0.1, shoulder, h + rough * Math.min(1, h))
}

/** @param {Brush} b */
export function mountain(b) {
  const step = 0.5
  const n = 4 / step
  const add = (/** @type {Vec[]} */ points, /** @type {Vec} */ toward) => {
    const f = panel(points, toward)
    const mean = points.reduce((s, p) => s + p[2], 0) / points.length
    const jag = noise(points[0][0] * 3, points[0][1] * 5)
    const colour = mean + jag * 0.4 > 1.95 ? '#ffffff' : f.normal[2] > 0.82 && mean < 0.9 ? '#8fc96f' : mean > 1.1 ? '#a99aa6' : mix('#a08c92', '#8f7f88', jag)
    b.solid([f], colour, { cast: false })
  }
  const at = (/** @type {number} */ i, /** @type {number} */ j) => /** @type {Vec} */ ([i * step, j * step, summit(i * step, j * step)])
  for (let sum = 0; sum < 2 * n; sum++) {
    for (let i = 0; i < n; i++) {
      const j = sum - i
      if (j < 0 || j >= n) continue
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      if ((i + j) % 2) { add([p, q, s], [0, 0, 1]); add([q, r, s], [0, 0, 1]) } else { add([p, q, r], [0, 0, 1]); add([p, r, s], [0, 0, 1]) }
      if (i === n - 1) add([[4, q[1], 0], [4, r[1], 0], r, q], [1, 0, 0])
      if (j === n - 1) add([[r[0], 4, 0], [s[0], 4, 0], s, r], [0, 1, 0])
    }
  }
  b.shade(cone(1.35, 1.35, 0, 2, 0.1, 3.1, 9))
  // Both ends of the tunnel.
  for (const side of /** @type {const} */ (['x', 'y'])) {
    const hole = (/** @type {number} */ r, /** @type {number} */ h) => [[3.5 - r, 0], [3.5 + r, 0], ...Array.from({ length: 7 }, (_, i) => [3.5 + Math.cos((i / 6) * Math.PI) * r, h + Math.sin((i / 6) * Math.PI) * r])].map(([a, c]) => /** @type {[number, number]} */ ([a, c]))
    b.flat(side, 4.01, [{ points: hole(0.36, 0.34), colour: '#d8c6b4' }, { points: hole(0.27, 0.34), colour: '#2a2438' }])
  }
  for (const [x, y, s] of [[3.75, 0.6, 0.8], [3.6, 1.6, 0.9], [3.8, 2.3, 0.7], [0.5, 3.8, 0.8], [1.5, 3.75, 0.9], [2.2, 3.85, 0.7], [3.2, 3.1, 0.7]]) b.at(x, y, summit(x, y) - 0.06, 1, () => pine(b, 0, 0, s, s > 0.85))
  // A hut near the top.
  b.at(2.75, 2.55, summit(2.75, 2.55) - 0.12, 0.72, () => {
    b.solid(box(0, 0, 0, 0.5, 0.46, 0.34), '#9b6a48')
    door(b, 'x', 0.25, 0.05)
    pane(b, 'y', 0.23, 0, 0.12, 0.16, 0.13)
    roof(b, 0, 0, 0.34, 0.5, 0.46, 0.28, 'x', '#c8503f', { wall: '#9b6a48', rows: 3 })
    b.smoke([-0.1, -0.08, 0.66])
    flag(b, 0.32, 0.3, 0, 0.6, '#f4715c')
  })
}

// ---------------------------------------------------------------- things that belong to the island

/** Next to the rails, with the platform at them. @param {Brush} b */
export function station(b) {
  b.at(8.5, 7.5, 0, 1, () => {
    b.solid(box(0.2, 0, 0, 0.58, 0.96, 0.09), '#d9cdbd')
    b.flat('z', 0.093, [{ points: rect(0.42, 0.46, -0.47, 0.47), colour: GLOW }])
    b.solid(box(-0.22, 0, 0, 0.34, 0.74, 0.36), WALL)
    b.at(0, 0, 0.09, 1, () => door(b, 'x', -0.05, 0, 0.13, 0.22, '#2fb0a5'))
    pane(b, 'x', -0.05, -0.22, 0.16)
    pane(b, 'x', -0.05, 0.22, 0.16)
    pane(b, 'y', 0.37, -0.22, 0.14)
    roof(b, -0.22, 0, 0.36, 0.34, 0.74, 0.2, 'y', '#2fb0a5', { rows: 3 })
    for (const y of [-0.38, 0.38]) b.solid(box(0.26, y, 0.09, 0.03, 0.03, 0.4), DARK)
    b.solid([panel([[-0.06, -0.46, 0.55], [0.4, -0.46, 0.49], [0.4, 0.46, 0.49], [-0.06, 0.46, 0.55]])], '#f4f0e8')
    b.halo([0.2, 0, 0.42], 1.4)
    b.at(0.3, 0.2, 0.09, 1, () => person(b, '#8472e0', '#c98f68', '#3a2a2a'))
    b.at(0.26, -0.18, 0.09, 1, () => person(b, '#f7b538', '#8a5a3c', '#2c2230'))
  })
}

/** What grows or lives on an empty plot. @param {Brush} b @param {number} col @param {number} row */
export function wild(b, col, row) {
  const n = noise(col + 2, row + 9)
  const m = noise(row + 1, col + 4)
  const petals = [['#ffffff', '#ffd45e'], ['#ef86a8', '#ffffff'], ['#f4715c', '#ffd45e'], ['#a48cf0', '#ffffff']][Math.floor(m * 4)]
  if (n > 0.8) {
    b.stamp(`tree${Math.floor(m * 3)}`, () => tree(b, 0, 0, 1.05, ['#63ac5c', '#7dbb57', '#4f9f62'][Math.floor(m * 3)], Math.floor(m * 3)))
    b.at(0.28, 0.24, 0, 1, () => b.stamp('bush', () => b.solid(blob(0, 0, 0.05, 0.09, 0.9, 1, 0.08), '#5aa257')))
  } else if (n > 0.64) {
    b.at(-0.16, -0.14, 0, 1, () => b.stamp('pine', () => pine(b, 0, 0, 1.05)))
    b.at(0.2, 0.16, 0, 0.72, () => b.stamp('pine', () => pine(b, 0, 0, 1.05)))
  } else if (n > 0.54) {
    b.stamp('stones', () => {
      b.solid(blob(-0.08, 0, 0.04, 0.14, 0.75, 1, 0.12), '#bdb4b2')
      b.solid(blob(0.12, 0.1, 0.02, 0.08, 0.8, 4, 0.12), '#cfc7c4')
    })
    flowers(b, 0.2, -0.16, petals, m)
  } else if (n > 0.42) sheep(b, m)
  else if (n > 0.24) {
    flowers(b, -0.16, 0.12, petals, m)
    flowers(b, 0.2, -0.12, [...petals].reverse(), m + 0.4)
    b.at(0.16, 0.26, 0, 1, () => b.stamp('bush', () => b.solid(blob(0, 0, 0.05, 0.09, 0.9, 1, 0.08), '#5aa257')))
  } else {
    b.stamp('grass', () => b.bunch(() => {
      for (const [x, y] of [[-0.22, 0.1], [0.16, -0.2], [0.22, 0.24], [-0.1, -0.24]]) for (const d of [-0.03, 0, 0.03]) b.solid(cone(x + d, y - d, 0, 0.016, 0, 0.11 - Math.abs(d), 4), '#6fb35c', { cast: false })
    }))
  }
}

/** @param {Brush} b @param {number} seed */
function sheep(b, seed) {
  for (const [x, y, d] of seed > 0.5 ? [[-0.14, -0.1, 0], [0.2, 0.18, 1.3]] : [[0, 0.05, 0.6]]) {
    b.move('nod', { at: [x, y, 0.08], seconds: 3.4, delay: d + seed * 4 }, () => b.at(x, y, 0, 1, () => {
      for (const [lx, ly] of [[-0.05, -0.03], [-0.05, 0.03], [0.05, -0.03], [0.05, 0.03]]) b.line([lx, ly, 0], [lx, ly, 0.06], 0.018, '#4a4250')
      b.solid(blob(0, 0, 0.1, 0.095, 0.82, 2, 0.12), '#fdf8f0')
      b.solid(ball(0.1, 0, 0.13, 0.042), '#4a4250', { cast: false })
    }))
  }
}

/** A sail boat for the lake. @param {Brush} b */
export function boat(b) {
  b.move('drift', { at: [6, 6, 0], seconds: 14, amount: 3.4 }, () => b.at(5.8, 6.05, -0.08, 1.1, () => {
    b.solid(loft([[-0.16, -0.05, 0], [0.12, -0.05, 0], [0.12, 0.05, 0], [-0.16, 0.05, 0]], [[-0.22, -0.09, 0.09], [0.22, -0.06, 0.09], [0.22, 0.06, 0.09], [-0.22, 0.09, 0.09]]), '#c8704f', { cast: false })
    b.line([0, 0, 0.09], [0, 0, 0.5], 0.02, WOOD)
    b.flat('y', 0, [{ points: [[0.02, 0.13], [0.24, 0.14], [0.02, 0.49]], colour: '#ffffff' }, { points: [[-0.02, 0.13], [-0.18, 0.15], [-0.02, 0.43]], colour: '#f4715c' }])
  }))
}

/** The middle of the rails, all the way round. @type {[number, number][]} */
export const TRACK = [[4, 3.5], [9, 3.5], [9.5, 4], [9.5, 9], [9, 9.5], [4, 9.5], [3.5, 9], [3.5, 4]]

/** One car of the train, pointing along +x and centred on nothing. @param {Brush} b @param {number} i 0 is the engine @param {number} turn */
export function wagon(b, i, turn) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h) => turned(x * c, x * s, z, w, d, h, turn)
  const no = { cast: false }
  const body = ['#f4715c', '#4c97e8', '#f7b538', '#2fb0a5'][i]
  b.solid(put(0, 0.05, 0.4, 0.2, 0.05), DARK, no)
  if (i === 0) {
    b.solid(put(0.05, 0.1, 0.28, 0.15, 0.13), body, no)
    b.solid(put(-0.12, 0.1, 0.15, 0.2, 0.24), body, no)
    b.solid(put(-0.12, 0.34, 0.19, 0.24, 0.03), '#ffffff', no)
    b.solid(cone(0.12 * c, 0.12 * s, 0.22, 0.03, 0.045, 0.11, 8), DARK, no)
    b.solid(ball(0.2 * c, 0.2 * s, 0.17, 0.035), GLOW, { cast: false, glow: true })
    b.halo([0.24 * c, 0.24 * s, 0.17], 1.3)
    b.smoke([0.12 * c, 0.12 * s, 0.36], 0.9)
  } else {
    b.solid(put(0, 0.1, 0.38, 0.2, 0.17), body, no)
    b.solid(put(0, 0.27, 0.42, 0.24, 0.035), '#ffffff', no)
    const side = Math.abs(s) > Math.abs(c) ? 'x' : 'y'
    if (Math.abs(Math.abs(s) - Math.abs(c)) > 0.5) b.flat(side, 0.104, [-0.12, 0, 0.12].map((a) => ({ points: rect(a - 0.04, a + 0.04, 0.16, 0.24), colour: b.light.night ? GLOW : '#dff2ff', glow: b.light.night })))
  }
}

/** The small rock next door with somebody's cabin on it. @param {Brush} b */
export function islet(b) {
  const no = { cast: false }
  b.solid([...cone(0, 0, -0.9, 0.12, 0.62, 0.7, 9)], '#8d6a83', no)
  b.solid(cone(0, 0, -0.2, 0.62, 0.78, 0.14, 11), '#b98a63', no)
  b.solid(cone(0, 0, -0.06, 0.78, 0.78, 0.06, 11), '#8fce70', no)
  crystal(b, 0.3, 0.3, -0.6, 0.16, 0.9)
  vine(b, [-0.1, 0.76, -0.05], 0.7)
  b.at(-0.15, -0.2, 0, 0.95, () => {
    b.solid(box(0, 0, 0, 0.46, 0.4, 0.26), '#a9744f')
    door(b, 'x', 0.23, 0.02, 0.12, 0.2, '#f7b538')
    pane(b, 'y', 0.2, 0, 0.08, 0.14, 0.12)
    roof(b, 0, 0, 0.26, 0.46, 0.4, 0.24, 'x', '#2fb0a5', { wall: '#a9744f', rows: 3 })
    b.smoke([-0.1, -0.06, 0.55])
  })
  b.at(-0.36, 0.32, 0, 0.9, () => tree(b, 0, 0, 0.95, '#ef9ab5', 1))
  b.at(0.36, 0.22, 0, 1, () => {
    for (let i = 0; i < 5; i++) b.solid(ball(Math.cos(i * 1.26) * 0.07, Math.sin(i * 1.26) * 0.07, 0.012, 0.025, 0.8, i), STONE, no)
    b.halo([0, 0, 0.05], 1.3)
    b.flame([0, 0, 0.02], 0.9)
  })
}

/** @param {Brush} b @param {string} a @param {string} c */
export function balloon(b, a, c) {
  const no = { cast: false }
  b.solid(box(0, 0, 0, 0.16, 0.16, 0.12), '#a9744f', no)
  for (const [x, y] of [[0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) b.line([x, y, 0.12], [x * 2, y * 2, 0.36], 0.012, WOOD)
  const rings = 7
  const sides = 12
  const at = (/** @type {number} */ i, /** @type {number} */ j) => {
    const t = (i / rings) * Math.PI * 0.86 + 0.44
    const r = Math.sin(t) * 0.42 * (t < 1 ? 0.82 + t * 0.18 : 1)
    return /** @type {Vec} */ ([Math.cos((j / sides) * 6.2832) * r, Math.sin((j / sides) * 6.2832) * r, 0.72 - Math.cos(t) * 0.46])
  }
  for (const half of [0, 1]) {
    /** @type {Face[]} */
    const faces = []
    for (let i = 0; i < rings; i++) for (let j = half; j < sides; j += 2) {
      const quad = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
      faces.push(panel(quad, [quad[0][0] + quad[1][0], quad[0][1] + quad[1][1], quad[0][2] - 0.72 + 0.001]))
    }
    b.solid(faces, half ? a : c, no)
  }
  b.halo([0, 0, 0.6], 2.2)
}

