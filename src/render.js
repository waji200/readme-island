// Puts the island together: rock, grass, water, buildings, sky.
import { BUILDINGS, pine, tree } from './buildings.js'
import { ball, box, cone, draw, loft, path, project, round, tint } from './mesh.js'

export const SIZE = 8
export const COLOURS = /** @type {const} */ ({ coral: '#f4715c', marigold: '#f7b538', teal: '#2fb0a5', violet: '#8472e0', sky: '#4c97e8', rose: '#ef86a8' })
const LETTERS = 'ABCDEFGH'

/** Plots nobody can build on: the pond and the stream that leaves it. */
const WATER = new Set(['D4', 'E4', 'E5', 'E6', 'E7', 'E8'])
/** Corners that would hang in the air. */
const MISSING = new Set(['A1', 'H1', 'A8', 'H8', 'A2', 'G1', 'H7'])

/** @type {Record<string, import('./mesh.js').Light & { night: boolean }>} */
export const SKIES = {
  dawn: { sun: [-0.2, 0.9, 0.75], light: '#ffe2cf', shade: '#8f8ab8', power: 1.15, night: false },
  day: { sun: [0.25, 0.75, 1.1], light: '#ffffff', shade: '#8d9cc9', power: 1.12, night: false },
  dusk: { sun: [0.9, 0.1, 0.7], light: '#ffd0a6', shade: '#7a6aa6', power: 1.15, night: false },
  night: { sun: [0.2, 0.7, 1], light: '#7f8fd0', shade: '#363e74', power: 1, night: true },
}

/** @typedef {{ plot: string, building: string, colour: string, name: string, url?: string }} Plot */

/** @param {string} plot "C4" @returns {{ x: number, y: number }} middle of that plot */
export const position = (plot) => ({ x: LETTERS.indexOf(plot[0]) + 0.5, y: Number(plot.slice(1)) - 0.5 })

/** Every plot that can hold a building. */
export const PLOTS = Array.from({ length: SIZE * SIZE }, (_, i) => `${LETTERS[i % SIZE]}${Math.floor(i / SIZE) + 1}`).filter((p) => !WATER.has(p) && !MISSING.has(p))

/** Which sky fits an hour of the day. @param {number} hour */
export const skyAt = (hour) => (hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night')

/** @param {{ plots: Plot[], sky?: keyof typeof SKIES | string, title?: string }} island @returns {string} */
export function render({ plots, sky = 'day', title = 'An island built by visitors' }) {
  const light = SKIES[sky] ?? SKIES.day
  const built = new Map(plots.map((p) => [p.plot, p]))
  /** @type {string[]} */
  const ground = []
  /** @type {string[]} */
  const above = []
  /** @type {string[]} */
  const signs = []

  // Back to front, so nearer things cover farther ones.
  const cells = Array.from({ length: SIZE * SIZE }, (_, i) => ({ col: i % SIZE, row: Math.floor(i / SIZE) })).sort((a, b) => a.col + a.row - (b.col + b.row) || a.col - b.col)
  for (const { col, row } of cells) {
    const plot = `${LETTERS[col]}${row + 1}`
    if (MISSING.has(plot)) continue
    const [x, y] = [col + 0.5, row + 0.5]
    const seed = noise(col, row)
    if (WATER.has(plot)) {
      ground.push(draw(box(x, y, -0.2, 1, 1, 0.1), '#58bfe3', light))
      const [wx, wy] = project([x, y, -0.1])
      ground.push(`<path class="q" style="animation-delay:-${(seed * 4).toFixed(1)}s" d="M${round(wx - 11)} ${round(wy)}q5.500 -3 11 0t11 0" fill="none" stroke="${tint('#ffffff', light, 0.7)}" stroke-width="1.6" stroke-linecap="round"/>`)
      continue
    }
    ground.push(draw(box(x, y, -0.2, 1, 1, 0.2), mix('#86c46b', '#9bd27a', seed), light))
    const spot = { x, y, z: 0, light, night: light.night, seed }
    const owner = built.get(plot)
    if (owner && BUILDINGS[owner.building]) {
      const colour = COLOURS[/** @type {keyof typeof COLOURS} */ (owner.colour)] ?? COLOURS.coral
      above.push(shadow(x, y, light), `<g><title>${escape(owner.name)}</title>${enlarge(x, y, BUILDINGS[owner.building].draw({ ...spot, colour }))}</g>`)
      if (owner.url) signs.push(sign(x, y, owner.name, light))
    } else above.push(wild(spot))
  }

  const css =
    '.i{animation:i 7s ease-in-out infinite alternate}@keyframes i{to{transform:translateY(-7px)}}' +
    '.r{animation:r 9s linear infinite}@keyframes r{to{transform:rotate(360deg)}}' +
    '.h{animation:r 60s linear infinite}' +
    '.s{opacity:0;animation:s 4.200s linear infinite}@keyframes s{0%{opacity:0;transform:none}15%{opacity:.75}100%{opacity:0;transform:translate(9px,-26px)}}' +
    '.w{animation:w 9s steps(1) infinite}@keyframes w{0%,82%{opacity:1}83%,92%{opacity:.25}93%{opacity:1}}' +
    '.q{animation:q 4s ease-in-out infinite alternate}@keyframes q{from{opacity:.15;transform:translateX(-4px)}to{opacity:.8;transform:translateX(5px)}}' +
    '.f{animation:f .7s ease-in-out infinite alternate}@keyframes f{to{transform:scaleY(1.350) skewX(5deg)}}' +
    '.c{animation:c 26s ease-in-out infinite alternate}@keyframes c{to{transform:translateX(46px)}}' +
    '.v{stroke-dasharray:9 7;animation:v .9s linear infinite}@keyframes v{to{stroke-dashoffset:-16}}' +
    '.beam{animation:b 7s linear infinite}@keyframes b{0%{transform:scaleX(1)}25%{transform:scaleX(.04)}50%{transform:scaleX(-1)}75%{transform:scaleX(-.04)}100%{transform:scaleX(1)}}' +
    '.k{animation:k 5s ease-in-out infinite alternate}@keyframes k{to{opacity:.25}}' +
    'path{stroke-linejoin:round}text{font:600 11.500px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}' +
    '@media(prefers-reduced-motion:reduce){*{animation:none!important}}'

  const [left, top, width, height] = [-400, -122, 800, 548]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escape(title)}">` +
    `<title>${escape(title)}</title><style>${css}</style>` +
    `<defs><radialGradient id="halo"><stop stop-color="#ffd86b" stop-opacity=".6"/><stop offset="1" stop-color="#ffd86b" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="beam"><stop stop-color="#ffe9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="beam2" x1="1" x2="0"><stop stop-color="#ffe9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient></defs>` +
    heavens(sky) + cloud(-300, 330, 1.1, light, 0) + cloud(262, 372, 0.9, light, -9) +
    `<g class="i" stroke-width=".7">${rock(light)}${ground.join('')}${waterfall(light)}${above.join('')}${signs.join('')}</g>` +
    cloud(-186, 392, 1.25, light, -16) + cloud(160, 60, 0.6, light, -4) + '</svg>'
  )
}

/** The rock under the grass: every edge plot gets its own tapering column. @param {import('./mesh.js').Light} light */
function rock(light) {
  /** @type {string[]} */
  const out = []
  for (let sum = 0; sum <= 2 * (SIZE - 1); sum++) {
    for (let col = 0; col < SIZE; col++) {
      const row = sum - col
      if (row < 0 || row >= SIZE || MISSING.has(`${LETTERS[col]}${row + 1}`)) continue
      const n = noise(col + 11, row + 5)
      const centre = Math.hypot(col - 3.5, row - 3.5)
      const deep = Math.max(0.5, 3.1 - centre * 0.52 + n * 0.9)
      out.push(draw(box(col + 0.5, row + 0.5, -0.55, 1, 1, 0.36), '#b98a63', light))
      const [x, y] = [col + 0.5, row + 0.5]
      const pull = 0.13
      const [tx, ty] = [x + (3.5 - col) * pull, y + (3.5 - row) * pull]
      const s = 0.3 + n * 0.12
      out.push(draw(loft([[tx - s, ty - s, -0.55 - deep], [tx + s, ty - s, -0.55 - deep], [tx + s, ty + s, -0.55 - deep], [tx - s, ty + s, -0.55 - deep]], [[x - 0.5, y - 0.5, -0.54], [x + 0.5, y - 0.5, -0.54], [x + 0.5, y + 0.5, -0.54], [x - 0.5, y + 0.5, -0.54]]), mix('#97708a', '#a97f7f', n), light))
    }
  }
  return out.join('')
}

/** The stream leaves the island on the +y side, below E8. @param {import('./mesh.js').Light} light */
function waterfall(light) {
  const [x0, x1, y] = [4.06, 4.94, 8.01]
  const fall = path([[x0, y, -0.1], [x1, y, -0.1], [x1 - 0.12, y + 0.06, -2.6], [x0 + 0.12, y + 0.06, -2.6]])
  const lines = [0.2, 0.42, 0.6, 0.8].map((t, i) => {
    const x = x0 + (x1 - x0) * t
    const [ax, ay] = project([x, y, -0.12])
    const [bx, by] = project([x, y + 0.05, -2.35 + i * 0.12])
    return `<path class="v" style="animation-delay:-${i * 0.3}s" d="M${round(ax)} ${round(ay)}L${round(bx)} ${round(by)}" stroke="${tint('#ffffff', light, 0.9)}" stroke-width="2.200" stroke-linecap="round"/>`
  })
  const [mx, my] = project([(x0 + x1) / 2, y + 0.06, -2.6])
  return `<path d="${fall}" fill="${tint('#6fcdec', light, 0.75)}" opacity=".92"/>${lines.join('')}` +
    [-14, 0, 14].map((dx, i) => `<ellipse class="k" style="animation-delay:-${i}s" cx="${round(mx + dx)}" cy="${round(my + Math.abs(dx) / 3)}" rx="15" ry="8" fill="${tint('#ffffff', light, 0.9)}" opacity=".8"/>`).join('')
}

/** Buildings are drawn a little larger than life, so they read well at README size.
 * @param {number} x @param {number} y @param {string} svg */
function enlarge(x, y, svg) {
  const [px, py] = project([x, y, 0])
  return `<g transform="translate(${round(px * (1 - GROW))} ${round(py * (1 - GROW))}) scale(${GROW})">${svg}</g>`
}
const GROW = 1.24

/** What grows on an empty plot. @param {import('./buildings.js').Spot extends infer S ? Omit<S & {}, 'colour'> : never} s */
function wild(s) {
  const spot = { ...s, colour: '#5fa463' }
  if (s.seed > 0.86) return shadow(s.x, s.y, s.light, 0.2) + tree(spot, 0.05, 0, 0.9)
  if (s.seed > 0.74) return shadow(s.x - 0.1, s.y, s.light, 0.18) + pine(spot, -0.1, 0, 0.9)
  if (s.seed > 0.62) return draw(ball(s.x + 0.12, s.y + 0.1, 0.04, 0.12, 0.7, s.seed * 9), '#c4bdb8', s.light)
  if (s.seed > 0.4) {
    return [[-0.2, 0.1], [0.15, -0.18], [0.22, 0.24]].map(([x, y], i) => draw(cone(s.x + x, s.y + y, 0, 0.03, 0, 0.1, 4), i === 1 ? '#fff0a8' : '#6fb35c', s.light)).join('')
  }
  return ''
}

/** @param {number} x @param {number} y @param {import('./mesh.js').Light} light @param {number} [r] */
function shadow(x, y, light, r = 0.42) {
  const [px, py] = project([x - 0.06, y - 0.1, 0.001])
  return `<ellipse cx="${round(px)}" cy="${round(py)}" rx="${round(r * 62)}" ry="${round(r * 34)}" fill="${tint('#4b7a4a', light, 0.35)}" opacity=".35"/>`
}

/** @param {number} x @param {number} y @param {string} text @param {import('./mesh.js').Light & { night: boolean }} light */
function sign(x, y, text, light) {
  const [px, py] = project([x + 0.42, y + 0.42, 0])
  const w = text.length * 6.300 + 16
  const [paper, ink] = light.night ? ['#2b3060', '#ffe9a0'] : ['#ffffff', '#2d3142']
  return `<g transform="translate(${round(px)} ${round(py)})"><path d="M0 4V-8" stroke="#7a5238" stroke-width="2.500"/><rect x="${round(-w / 2)}" y="-25" width="${round(w)}" height="18" rx="4.500" fill="${paper}" stroke="#7a5238" stroke-width="1.200"/><text x="0" y="-12" text-anchor="middle" fill="${ink}">${escape(text)}</text></g>`
}

/** @param {string} sky */
function heavens(sky) {
  if (sky === 'night') {
    const stars = Array.from({ length: 26 }, (_, i) => `<circle class="k" style="animation-delay:-${(noise(i, 3) * 5).toFixed(1)}s" cx="${round(-385 + noise(i, 1) * 770)}" cy="${round(-112 + noise(i, 2) * 190)}" r="${round(0.8 + noise(i, 4) * 1.2)}" fill="#c9b458"/>`)
    return `${stars.join('')}<path fill="#f2d675" d="M292 -84a27 27 0 1 0 22 40a22 22 0 0 1 -22 -40z"/>`
  }
  const [x, y, colour] = sky === 'dawn' ? [-300, 10, '#ffb27a'] : sky === 'dusk' ? [296, 16, '#ff9466'] : [286, -66, '#ffd257']
  return `<circle cx="${x}" cy="${y}" r="42" fill="${colour}" opacity=".22"/><circle cx="${x}" cy="${y}" r="27" fill="${colour}"/>`
}

/** @param {number} x @param {number} y @param {number} size @param {import('./mesh.js').Light & { night: boolean }} light @param {number} delay */
function cloud(x, y, size, light, delay) {
  const colour = light.night ? '#5b659c' : tint('#ffffff', light, 0.95)
  const low = light.night ? '#464f85' : tint('#dfe7f5', light, 0.8)
  return `<g transform="translate(${x} ${y}) scale(${size})"><g class="c" style="animation-delay:${delay}s" opacity=".96"><path fill="${low}" d="M-46 14a17 17 0 0 1 4 -33a27 27 0 0 1 50 -9a21 21 0 0 1 33 14a14 14 0 0 1 2 28z"/><path fill="${colour}" d="M-44 8a14 14 0 0 1 4 -27a26 26 0 0 1 48 -8a20 20 0 0 1 31 13a11 11 0 0 1 1 22z"/></g></g>`
}

/** The same number for the same plot, every time. @param {number} a @param {number} b */
function noise(a, b) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** @param {string} a @param {string} b @param {number} t */
function mix(a, b, t) {
  const part = (/** @type {string} */ hex, /** @type {number} */ i) => Number.parseInt(hex.slice(i, i + 2), 16)
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`
}

/** @param {string} text */
export const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
