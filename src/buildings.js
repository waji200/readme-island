// Everything a visitor can build. Each one fits inside a single plot, with its
// middle at (x, y) and its feet at height z.
import { ball, box, cone, draw, gable, path, project, round, tint } from './mesh.js'

/**
 * @typedef {{ x: number, y: number, z: number, colour: string, light: import('./mesh.js').Light, night: boolean, seed: number }} Spot
 * @typedef {{ label: string, draw: (spot: Spot) => string }} Building
 */

const WALL = '#fff3e0'
const STONE = '#cfc8c0'
const WOOD = '#a9744f'
const LEAF = '#5fa463'
const GLOW = '#ffd86b'

/** A lit or dark window on the side that faces +x or +y.
 * @param {Spot} s @param {'x' | 'y'} side @param {number} at how far out the wall is @param {number} along @param {number} up @param {number} w @param {number} h */
function pane(s, side, at, along, up, w, h) {
  /** @param {number} a @param {number} z @returns {import('./mesh.js').Vec} */
  const p = (a, z) => (side === 'x' ? [s.x + at, s.y + a, s.z + z] : [s.x + a, s.y + at, s.z + z])
  const d = path([p(along - w / 2, up), p(along + w / 2, up), p(along + w / 2, up + h), p(along - w / 2, up + h)])
  return s.night ? `<path class="w" style="animation-delay:-${(s.seed * 7 + along * 3).toFixed(1)}s" fill="${GLOW}" d="${d}"/>` : `<path fill="${tint('#5b7c99', s.light, 0.5)}" d="${d}"/>`
}

/** @param {Spot} s @param {'x' | 'y'} side @param {number} at @param {number} along @param {number} w @param {number} h */
function door(s, side, at, along, w, h) {
  /** @param {number} a @param {number} z @returns {import('./mesh.js').Vec} */
  const p = (a, z) => (side === 'x' ? [s.x + at, s.y + a, s.z + z] : [s.x + a, s.y + at, s.z + z])
  return `<path fill="${tint(WOOD, s.light, 0.45)}" d="${path([p(along - w / 2, 0), p(along + w / 2, 0), p(along + w / 2, h), p(along - w / 2, h)])}"/>`
}

/** @param {Spot} s @param {number} x @param {number} y @param {number} z */
const smoke = (s, x, y, z) => {
  const [px, py] = project([s.x + x, s.y + y, s.z + z])
  return [0, 1, 2].map((i) => `<circle class="s" style="animation-delay:-${i * 1.4}s" cx="${round(px)}" cy="${round(py)}" r="3.4" fill="${s.night ? '#8b93b8' : '#ffffff'}"/>`).join('')
}

/** @param {Spot} s @param {number} x @param {number} y @param {number} size */
export function tree(s, x, y, size, colour = LEAF) {
  const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
  return d(cone(s.x + x, s.y + y, s.z, 0.045 * size, 0.035 * size, 0.2 * size, 6), WOOD) + d(ball(s.x + x, s.y + y, s.z + 0.38 * size, 0.23 * size, 1.1, s.seed + x * 9), colour)
}

/** @param {Spot} s @param {number} x @param {number} y @param {number} size */
export function pine(s, x, y, size) {
  const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
  const [px, py] = [s.x + x, s.y + y]
  return (
    d(cone(px, py, s.z, 0.045 * size, 0.04 * size, 0.14 * size, 6), WOOD) +
    d(cone(px, py, s.z + 0.12 * size, 0.23 * size, 0, 0.36 * size, 8), '#3f8a63') +
    d(cone(px, py, s.z + 0.3 * size, 0.18 * size, 0, 0.32 * size, 8), '#479a6d') +
    d(cone(px, py, s.z + 0.47 * size, 0.12 * size, 0, 0.27 * size, 8), '#52ab7a')
  )
}

/** @type {Record<string, Building>} */
export const BUILDINGS = {
  house: {
    label: 'House',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      return (
        d(box(s.x, s.y, s.z, 0.62, 0.52, 0.34), WALL) +
        door(s, 'x', 0.311, 0.1, 0.13, 0.23) + pane(s, 'x', 0.311, -0.12, 0.12, 0.13, 0.12) +
        pane(s, 'y', 0.261, -0.15, 0.12, 0.13, 0.12) + pane(s, 'y', 0.261, 0.13, 0.12, 0.13, 0.12) +
        d(box(s.x - 0.14, s.y - 0.1, s.z + 0.4, 0.09, 0.09, 0.3), '#b5654d') +
        d(gable(s.x, s.y, s.z + 0.34, 0.74, 0.64, 0.3, 'x'), s.colour) +
        smoke(s, -0.14, -0.1, 0.74)
      )
    },
  },
  tower: {
    label: 'Clock tower',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const [cx, cy] = project([s.x, s.y + 0.19, s.z + 0.86])
      return (
        d(box(s.x, s.y, s.z, 0.5, 0.5, 0.1), STONE) + d(box(s.x, s.y, s.z + 0.1, 0.38, 0.38, 0.92), WALL) +
        door(s, 'x', 0.251, 0, 0.12, 0.08) +
        pane(s, 'x', 0.191, 0, 0.3, 0.09, 0.16) + pane(s, 'x', 0.191, 0, 0.62, 0.09, 0.16) + pane(s, 'y', 0.191, 0, 0.38, 0.09, 0.16) +
        `<g transform="translate(${round(cx)} ${round(cy)}) matrix(.866 .5 0 1 0 0)"><circle r="6.4" fill="${s.night ? GLOW : '#ffffff'}"/><path class="h" d="M0 0V-4.6" stroke="#3a3a4a" stroke-width="1.3"/><path d="M0 0L2.8 1.2" stroke="#3a3a4a" stroke-width="1.3"/></g>` +
        d(box(s.x, s.y, s.z + 1.02, 0.46, 0.46, 0.06), STONE) +
        d(cone(s.x, s.y, s.z + 1.08, 0.31, 0, 0.46, 4), s.colour)
      )
    },
  },
  lighthouse: {
    label: 'Lighthouse',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const bands = [0, 1, 2, 3].map((i) => d(cone(s.x, s.y, s.z + 0.08 + i * 0.26, 0.25 - i * 0.03, 0.22 - i * 0.03, 0.26, 12), i % 2 ? '#ffffff' : s.colour)).join('')
      const [lx, ly] = project([s.x, s.y, s.z + 1.24])
      const beam = s.night ? `<g class="beam" style="transform-origin:${round(lx)}px ${round(ly)}px"><path fill="url(#beam)" d="M${round(lx)} ${round(ly)}l150 -26v52z"/><path fill="url(#beam2)" d="M${round(lx)} ${round(ly)}l-150 -26v52z"/></g>` : ''
      return (
        d(cone(s.x, s.y, s.z, 0.36, 0.33, 0.08, 12), STONE) + bands + d(cone(s.x, s.y, s.z + 1.12, 0.2, 0.2, 0.04, 12), '#4a4f63') +
        beam + `${s.night ? `<circle cx="${round(lx)}" cy="${round(ly)}" r="13" fill="url(#halo)"/>` : ''}` +
        (s.night ? draw(cone(s.x, s.y, s.z + 1.16, 0.12, 0.12, 0.16, 10), '#ffe9a0', { ...s.light, light: '#ffffff', shade: '#ffffff' }) : d(cone(s.x, s.y, s.z + 1.16, 0.12, 0.12, 0.16, 10), '#ffe9a0')) +
        d(cone(s.x, s.y, s.z + 1.32, 0.17, 0, 0.18, 12), '#4a4f63')
      )
    },
  },
  windmill: {
    label: 'Windmill',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const [hx, hy] = project([s.x, s.y + 0.24, s.z + 0.86])
      const blade = `<path d="M-1.6 -3L-1.6 -31L1 -31L6.5 -29L6.5 -7L1.6 -3Z" fill="${tint('#fffaf0', s.light, 0.9)}" stroke="${tint(WOOD, s.light, 0.6)}" stroke-width="1"/>`
      return (
        d(cone(s.x, s.y, s.z, 0.31, 0.2, 0.84, 8), WALL) + door(s, 'x', 0.275, 0, 0.13, 0.22) + pane(s, 'x', 0.235, 0, 0.42, 0.1, 0.13) +
        d(cone(s.x, s.y, s.z + 0.84, 0.25, 0, 0.27, 8), s.colour) +
        `<g transform="translate(${round(hx)} ${round(hy)}) matrix(.866 .5 0 1 0 0)"><g class="r">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})">${blade}</g>`).join('')}</g><circle r="3.4" fill="${tint(WOOD, s.light, 0.6)}"/></g>`
      )
    },
  },
  cafe: {
    label: 'Café',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const stripes = [0, 1, 2, 3, 4, 5].map((i) => {
        const a = -0.3 + i * 0.1
        return draw(gableSlope(s, a, 0.1), i % 2 ? '#ffffff' : s.colour, s.light)
      }).join('')
      return (
        d(box(s.x - 0.08, s.y - 0.1, s.z, 0.6, 0.5, 0.42), WALL) + d(box(s.x - 0.08, s.y - 0.1, s.z + 0.42, 0.66, 0.56, 0.06), s.colour) +
        door(s, 'x', 0.221, -0.22, 0.12, 0.25) + pane(s, 'x', 0.221, 0.02, 0.12, 0.18, 0.16) +
        pane(s, 'y', 0.151, -0.18, 0.08, 0.2, 0.17) + pane(s, 'y', 0.151, 0.08, 0.08, 0.2, 0.17) + stripes +
        d(cone(s.x + 0.32, s.y + 0.3, s.z, 0.015, 0.015, 0.26, 6), WOOD) + d(cone(s.x + 0.32, s.y + 0.3, s.z + 0.24, 0.17, 0, 0.1, 8), s.colour) +
        d(cone(s.x + 0.32, s.y + 0.3, s.z + 0.08, 0.08, 0.08, 0.02, 8), '#ffffff')
      )
    },
  },
  observatory: {
    label: 'Observatory',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      return (
        d(cone(s.x, s.y, s.z, 0.38, 0.36, 0.4, 12), WALL) + door(s, 'x', 0.365, 0, 0.13, 0.22) + pane(s, 'y', 0.365, 0, 0.14, 0.12, 0.13) +
        d(cone(s.x, s.y, s.z + 0.4, 0.4, 0.4, 0.05, 12), STONE) +
        d(cone(s.x, s.y, s.z + 0.45, 0.35, 0.29, 0.17, 12), s.colour) + d(cone(s.x, s.y, s.z + 0.62, 0.29, 0.13, 0.13, 12), s.colour) + d(cone(s.x, s.y, s.z + 0.75, 0.13, 0, 0.03, 12), s.colour) +
        tube([s.x + 0.12, s.y + 0.02, s.z + 0.6], [s.x + 0.4, s.y - 0.02, s.z + 0.88], 0.06, s)
      )
    },
  },
  garden: {
    label: 'Garden',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const beds = [[-0.22, -0.2], [0.18, -0.2], [-0.22, 0.2], [0.18, 0.2]]
      return beds.map(([x, y], i) => {
        const flowers = [[-0.09, -0.07], [0.08, -0.06], [-0.07, 0.08], [0.09, 0.07], [0, 0]]
          .map(([fx, fy], j) => d(ball(s.x + x + fx, s.y + y + fy, s.z + 0.16, 0.045, 1, j), (i + j) % 3 ? s.colour : '#ffffff')).join('')
        return d(box(s.x + x, s.y + y, s.z, 0.32, 0.3, 0.07), WOOD) + d(box(s.x + x, s.y + y, s.z + 0.07, 0.27, 0.25, 0.04), LEAF) + flowers
      }).join('')
    },
  },
  forest: {
    label: 'Little forest',
    draw: (s) => pine(s, -0.24, -0.22, 1.15) + tree(s, 0.2, -0.24, 0.95, s.colour) + tree(s, -0.26, 0.2, 0.85) + pine(s, 0.22, 0.2, 1),
  },
  tent: {
    label: 'Camp',
    draw(s) {
      const d = (/** @type {import('./mesh.js').Face[]} */ f, /** @type {string} */ c) => draw(f, c, s.light)
      const [fx, fy] = project([s.x + 0.32, s.y + 0.28, s.z + 0.05])
      return (
        pine(s, -0.3, -0.3, 0.95) + d(gable(s.x - 0.02, s.y - 0.04, s.z, 0.52, 0.5, 0.4, 'x'), s.colour) +
        `<path fill="${s.night ? GLOW : tint('#5a4a42', s.light, 0.5)}" d="${path([[s.x + 0.241, s.y - 0.14, s.z], [s.x + 0.241, s.y + 0.06, s.z], [s.x + 0.241, s.y - 0.04, s.z + 0.27]])}"/>` +
        d(cone(s.x + 0.32, s.y + 0.28, s.z, 0.08, 0.06, 0.04, 6), STONE) +
        (s.night ? `<circle cx="${round(fx)}" cy="${round(fy)}" r="20" fill="url(#halo)"/>` : '') +
        `<path class="f" style="transform-origin:${round(fx)}px ${round(fy)}px" fill="#ff9d3c" d="M${round(fx - 3.4)} ${round(fy)}q-1 -5 3.4 -10q4.400 5 3.400 10z"/>`
      )
    },
  },
}

/** One stripe of an awning on the +y side. @param {Spot} s @param {number} along @param {number} w @returns {import('./mesh.js').Face[]} */
function gableSlope(s, along, w) {
  const x = s.x - 0.03 + along
  return [{ normal: [0, 0.6, 0.8], points: [[x, s.y + 0.15, s.z + 0.38], [x + w, s.y + 0.15, s.z + 0.38], [x + w, s.y + 0.32, s.z + 0.28], [x, s.y + 0.32, s.z + 0.28]] }]
}

/** @param {import('./mesh.js').Vec} from @param {import('./mesh.js').Vec} to @param {number} r @param {Spot} s */
function tube(from, to, r, s) {
  const [ax, ay] = project(from)
  const [bx, by] = project(to)
  return `<path d="M${round(ax)} ${round(ay)}L${round(bx)} ${round(by)}" stroke="${tint('#4a4f63', s.light, 0.7)}" stroke-width="${r * 110}" stroke-linecap="round"/><path d="M${round(ax + (bx - ax) * 0.8)} ${round(ay + (by - ay) * 0.8)}L${round(bx)} ${round(by)}" stroke="${tint('#c9ced9', s.light, 0.8)}" stroke-width="${r * 130}" stroke-linecap="butt"/>`
}
