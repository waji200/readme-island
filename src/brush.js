// What the island is painted with. Everything on the island asks a brush for
// solids, windows, smoke and so on, and never knows whether they become SVG
// (this file, for the README) or WebGL (web/brush.js, for the 3D page).
import { COS, SCALE, SIN, UP, VIEW, dot, hull, project, round, tint, unit } from './mesh.js'

/** @typedef {import('./mesh.js').Vec} Vec @typedef {import('./mesh.js').Face} Face @typedef {import('./mesh.js').Light} Light */
/** @typedef {'x' | 'y' | 'z'} Side which way a flat thing faces */
/** @typedef {{ points: [number, number][], colour: string, glow?: boolean }} Shape on a flat plane: how far along, how far up */
/** @typedef {'bob' | 'sway' | 'nod' | 'hop' | 'drift'} Motion */
/**
 * @typedef {object} Brush
 * @property {Light} light
 * @property {(x: number, y: number, z: number, scale: number, paint: () => void) => void} at everything inside is measured from here
 * @property {(faces: Face[], colour: string, options?: { cast?: boolean, glow?: boolean }) => void} solid
 * @property {(side: Side, out: number, shapes: Shape[]) => void} flat shapes on a wall that faces x or y
 * @property {(at: Vec, side: Side, seconds: number, shapes: Shape[], options?: { ticks?: number }) => void} spin
 * @property {(motion: Motion, options: { at: Vec, seconds?: number, delay?: number, amount?: number }, paint: () => void) => void} move
 * @property {(at: Vec, size?: number) => void} smoke
 * @property {(at: Vec, size?: number, colour?: string) => void} halo only at night
 * @property {(at: Vec, size?: number) => void} flame
 * @property {(at: Vec) => void} beam only at night
 * @property {(from: Vec, to: Vec, width: number, colour: string) => void} line
 * @property {(faces: Face[], colour: string) => void} glass see-through
 * @property {(from: Vec, to: Vec, i: number) => void} jet an arc of water
 * @property {(faces: Face[]) => void} shade a shadow without the thing
 * @property {(at: Vec, n: number) => void} ripple a glint on the water
 * @property {(at: Vec) => void} waves rings that spread
 * @property {(paint: () => void) => void} bunch small things that don't cover each other, joined to save shapes
 * @property {(key: string, paint: () => void) => void} stamp the same thing in many places, drawn once
 */

/** @param {Side} side @param {number} out @param {number} a @param {number} b @returns {Vec} */
export const onWall = (side, out, a, b) => (side === 'x' ? [out, a, b] : side === 'y' ? [a, out, b] : [a, b, out])

/** Leaves out the shapes that other shapes cover completely. @param {string[]} pieces painted back to front @param {[number, number, number, number]} frame left, top, width, height */
export function visible(pieces, [left, top, width, height]) {
  const owner = new Int32Array(width * height).fill(-1)
  pieces.forEach((piece, id) => {
    const d = piece.match(/^<path class="[^"]*" d="([^"]*)"\/>$/)?.[1]
    if (!d) return
    for (const part of d.split('z').filter(Boolean)) {
      const numbers = (part.match(/-?[\d.]+/g) ?? []).map(Number)
      let [x, y] = [numbers[0] - left, numbers[1] - top]
      const points = [[x, y]]
      for (let i = 2; i < numbers.length; i += 2) points.push([(x += numbers[i]), (y += numbers[i + 1])])
      const ys = points.map((p) => p[1])
      for (let row = Math.max(0, Math.floor(Math.min(...ys))); row <= Math.min(height - 1, Math.max(...ys)); row++) {
        /** @type {number[]} */
        const cuts = []
        points.forEach(([x0, y0], i) => {
          const [x1, y1] = points[(i + 1) % points.length]
          if (y0 <= row + 0.5 !== y1 <= row + 0.5) cuts.push(x0 + ((row + 0.5 - y0) / (y1 - y0)) * (x1 - x0))
        })
        cuts.sort((a, b) => a - b)
        for (let i = 0; i + 1 < cuts.length; i += 2) for (let col = Math.max(0, Math.round(cuts[i])); col < Math.min(width, Math.round(cuts[i + 1])); col++) owner[row * width + col] = id
      }
    }
  })
  const seen = new Set(owner)
  return pieces.filter((piece, id) => !piece.startsWith('<path class') || seen.has(id))
}

/** @implements {Brush} */
export class SvgBrush {
  /** @param {Light} light */
  constructor(light) {
    this.light = light
    this.sun = unit(light.sun)
    /** @type {string[]} */
    this.out = []
    /** @type {string[]} */
    this.defs = []
    /** Outlines of shadows, on the ground. @type {string[]} */
    this.shadows = []
    /** @type {Map<string, string>} */
    this.palette = new Map()
    /** @type {Map<string, string>} */
    this.stamps = new Map()
    this.origin = /** @type {Vec} */ ([0, 0, 0])
    this.size = 1
    this.ground = 0
    this.casting = true
  }

  /** @param {Vec} p @returns {Vec} */
  world([x, y, z]) {
    return [this.origin[0] + x * this.size, this.origin[1] + y * this.size, this.origin[2] + z * this.size]
  }
  /** @param {Vec} p */
  screen(p) {
    return project(this.world(p)).map(round)
  }
  /** A colour becomes a class, because it is needed for the fill and for the thin outline that closes the seams. @param {string} colour */
  paint(colour) {
    let name = this.palette.get(colour)
    if (!name) this.palette.set(colour, (name = `c${this.palette.size.toString(36)}`))
    return name
  }
  /** Runs something and hands back what it painted instead of keeping it. @param {() => void} paint */
  capture(paint) {
    const before = this.out
    this.out = []
    paint()
    const text = this.out.join('')
    this.out = before
    return text
  }
  /** @type {Brush['bunch']} */
  bunch(paint) {
    const before = this.out
    this.out = []
    paint()
    /** @type {Map<string, string>} */
    const joined = new Map()
    for (const piece of this.out) {
      const m = piece.match(/^<path ([^>]*) d="([^"]*)"\/>$/)
      if (m) joined.set(m[1], (joined.get(m[1]) ?? '') + m[2])
      else joined.set(piece, '')
    }
    for (const [key, d] of joined) before.push(d ? `<path ${key} d="${d}"/>` : key)
    this.out = before
  }
  css() {
    return [...this.palette].map(([colour, name]) => `.${name}{fill:${colour};stroke:${colour}}`).join('')
  }

  /** @type {Brush['at']} */
  at(x, y, z, scale, paint) {
    const [origin, size, ground] = [this.origin, this.size, this.ground]
    this.origin = this.world([x, y, z])
    this.size *= scale
    this.ground = this.origin[2]
    paint()
    ;[this.origin, this.size, this.ground] = [origin, size, ground]
  }

  /** @type {Brush['solid']} */
  solid(faces, colour, { cast = true, glow = false } = {}) {
    /** @type {Map<string, string>} */
    const byColour = new Map()
    const shades = faces.length > 40 ? 8 : 14
    for (const { points, normal } of faces) {
      if (dot(normal, VIEW) <= 0.001) continue
      const amount = Math.round(Math.max(0, dot(normal, this.sun)) * shades) / shades
      const name = this.paint(glow ? colour : tint(colour, this.light, amount))
      byColour.set(name, (byColour.get(name) ?? '') + this.path(points))
    }
    for (const [name, d] of byColour) this.out.push(`<path class="${name}" d="${d}"/>`)
    if (cast && this.casting) this.shade(faces)
  }

  /** @param {Face[]} faces */
  shade(faces) {
    const [sx, sy, sz] = this.sun
    /** @type {[number, number][]} */
    const spots = faces.flatMap((f) => f.points).map((p) => {
      const [x, y, z] = this.world(p)
      const k = Math.max(0, z - this.ground) / sz
      const [px, py] = project([x - sx * k, y - sy * k, this.ground])
      return [round(px), round(py)]
    })
    this.shadows.push(`M${hull(spots).map((p) => p.join(' ')).join('L')}Z`)
  }

  /** @param {Vec[]} points */
  path(points) {
    let [px, py] = this.screen(points[0])
    let d = `M${px} ${py}`
    // Relative steps are shorter to write than positions.
    for (const p of points.slice(1)) {
      const [x, y] = this.screen(p)
      const [dx, dy] = [round(x - px), round(y - py)]
      d += `l${dx}${dy < 0 ? '' : ' '}${dy}`
      ;[px, py] = [x, y]
    }
    return `${d}z`
  }

  /** @type {Brush['flat']} */
  flat(side, out, shapes) {
    const bright = this.facing(side)
    for (const { points, colour, glow } of shapes) {
      const at = points.map(([a, b]) => onWall(side, out, a, b))
      this.out.push(`<path class="${this.paint(glow ? colour : tint(colour, this.light, bright))}${glow === true && this.light.night ? ' w' : ''}"${glow && this.light.night ? ` style="animation-delay:-${(((this.origin[0] * 7 + points[0][0] * 31) % 9 + 9) % 9).toFixed(1)}s"` : ''} d="${this.path(at)}"/>`)
    }
  }
  /** @param {Side} side */
  facing(side) {
    return Math.max(0, this.sun[side === 'x' ? 0 : side === 'y' ? 1 : 2])
  }

  /** @type {Brush['spin']} */
  spin(at, side, seconds, shapes, { ticks } = {}) {
    const [px, py] = this.screen(at)
    const u = (SCALE * this.size) / 100
    const [ax, ay, bx, by] = side === 'y' ? [COS, SIN, 0, -UP] : side === 'x' ? [-COS, SIN, 0, -UP] : [COS, SIN, -COS, SIN]
    const m = [ax * u, ay * u, bx * u, by * u].map((n) => n.toFixed(3)).join(' ')
    const bright = this.facing(side)
    const paths = shapes.map((s) => `<path class="${this.paint(s.glow ? s.colour : tint(s.colour, this.light, Math.max(0.35, bright)))}" d="M${s.points.map(([a, b]) => `${round(a * 100)} ${round(b * 100)}`).join('L')}Z"/>`).join('')
    const timing = ticks ? `;animation-timing-function:steps(${ticks})` : ''
    this.out.push(`<g transform="translate(${px} ${py})matrix(${m} 0 0)" stroke-width="0"><g class="r" style="animation-duration:${seconds}s${timing}">${paths}</g></g>`)
  }

  /** @type {Brush['move']} */
  move(motion, { at, seconds = 4, delay = 0, amount = 1 }, paint) {
    const [x, y] = this.screen(at)
    this.out.push(`<g class="${motion}" style="transform-origin:${x}px ${y}px;animation-duration:${seconds}s;animation-delay:-${round(delay)}s;--a:${amount}">${this.capture(paint)}</g>`)
  }

  /** @type {Brush['smoke']} */
  smoke(at, size = 1) {
    const [x, y] = this.screen(at)
    const colour = this.light.night ? '#8b93b8' : tint('#ffffff', this.light, 0.9)
    this.out.push([0, 1, 2].map((i) => `<circle class="s" style="animation-delay:-${round(i * 1.4)}s" cx="${x}" cy="${y}" r="${round(3.6 * size * this.size)}" fill="${colour}"/>`).join(''))
  }
  /** @type {Brush['halo']} */
  halo(at, size = 1, colour = 'halo') {
    if (!this.light.night) return
    const [x, y] = this.screen(at)
    this.out.push(`<circle cx="${x}" cy="${y}" r="${round(22 * size * this.size)}" fill="url(#${colour})"/>`)
  }
  /** @type {Brush['flame']} */
  flame(at, size = 1) {
    const [x, y] = this.screen(at)
    const k = size * this.size
    this.out.push(`<g class="f" style="transform-origin:${x}px ${y}px"><path fill="#ff8f3c" d="M${round(x - 3.6 * k)} ${y}q${-k} ${-5 * k} ${round(3.6 * k)} ${round(-11 * k)}q${round(4.6 * k)} ${-6 * k + 11 * k > 0 ? round(6 * k) : 0} ${round(3.6 * k)} ${round(11 * k)}z"/><circle cx="${x}" cy="${round(y - 2.4 * k)}" r="${round(1.8 * k)}" fill="#ffe28a"/></g>`)
  }
  /** @type {Brush['beam']} */
  beam(at) {
    if (!this.light.night) return
    const [x, y] = this.screen(at)
    this.out.push(`<g class="beam" style="transform-origin:${x}px ${y}px"><path fill="url(#beam)" d="M${x} ${y}l190 -30v60z"/><path fill="url(#beam2)" d="M${x} ${y}l-190 -30v60z"/></g>`)
  }
  /** @type {Brush['line']} */
  line(from, to, width, colour) {
    const [a, b] = [this.screen(from), this.screen(to)]
    this.out.push(`<path fill="none" stroke="${tint(colour, this.light, 0.6)}" stroke-width="${round(width * SCALE * this.size)}" stroke-linecap="round" d="M${a.join(' ')}L${b.join(' ')}"/>`)
  }

  /** @type {Brush['glass']} */
  glass(faces, colour) {
    this.out.push(`<g opacity="${this.light.night ? 0.42 : 0.5}">`)
    this.solid(faces, this.light.night ? '#ffe9a0' : colour, { glow: this.light.night })
    this.out.push('</g>')
  }
  /** @type {Brush['jet']} */
  jet(from, to, i) {
    const [a, b, c] = [this.screen(from), this.screen([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2] + 0.12]), this.screen(to)]
    this.out.push(`<path class="v" style="animation-delay:-${round(i * 0.17)}s" d="M${a.join(' ')}Q${b.join(' ')} ${c.join(' ')}" fill="none" stroke="${tint('#dff6ff', this.light, 0.9)}" stroke-width="${round(1.6 * this.size)}" stroke-linecap="round"/>`)
  }
  /** @type {Brush['ripple']} */
  ripple(at, n) {
    const [x, y] = this.screen(at)
    this.out.push(`<path class="q" style="animation-delay:-${round(n * 4)}s" d="M${round(x - 12 + n * 8)} ${round(y - 3 + n * 5)}q5.5 -3 11 0t11 0" fill="none" stroke="${tint('#ffffff', this.light, 0.7)}" stroke-width="1.6" stroke-linecap="round"/>`)
  }
  /** @type {Brush['waves']} */
  waves(at) {
    const [x, y] = this.screen(at)
    this.out.push([0, 1, 2].map((i) => `<circle class="o" style="transform-origin:${x}px ${y}px;animation-delay:-${i}s" cx="${x}" cy="${y}" r="20" fill="none" stroke="#ff8f86" stroke-width="1.4"/>`).join(''))
  }

  /** @type {Brush['stamp']} */
  stamp(key, paint) {
    const name = `${key}@${round(this.size * 100)}`
    let id = this.stamps.get(name)
    if (!id) {
      this.stamps.set(name, (id = `u${this.stamps.size.toString(36)}`))
      const [origin, ground, casting] = [this.origin, this.ground, this.casting]
      this.origin = [0, 0, 0]
      this.casting = false
      this.defs.push(`<g id="${id}">${this.capture(paint)}</g>`)
      ;[this.origin, this.ground, this.casting] = [origin, ground, casting]
    }
    const [x, y] = this.screen([0, 0, 0])
    this.out.push(`<use href="#${id}" x="${x}" y="${y}"/>`)
    // The shadow depends on nothing but the shape, but it lies on another layer.
    if (this.casting) this.capture(paint)
  }
}
