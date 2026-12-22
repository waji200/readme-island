// Everything a visitor can build. Each one fits on a single plot and is
// painted around the middle of it: x to the right front, y to the left front.
import { ball, blob, box, cone, loft, mix, panel, ring, turned } from './mesh.js'
import { DARK, GLASS, GLOW, LEAF, STONE, WALL, WOOD, arch, disc, dome, door, fence, flag, flowers, lamp, pane, person, pine, rect, roof, spire, tree, vault } from './parts.js'

/** @typedef {import('./brush.js').Brush} Brush */
/** @typedef {{ label: string, paint: (b: Brush, colour: string, seed: number) => void }} Building */

/** @type {Record<string, Building>} */
export const BUILDINGS = {
  house: {
    label: 'House',
    paint(b, c, seed) {
      fence(b, 0.42)
      b.solid(box(-0.03, -0.04, 0, 0.6, 0.5, 0.05), STONE)
      b.solid(box(-0.03, -0.04, 0.05, 0.56, 0.46, 0.3), WALL)
      b.solid(box(-0.2, -0.14, 0.4, 0.09, 0.09, 0.32), '#b5654d')
      b.at(0, 0, 0.05, 1, () => door(b, 'x', 0.25, 0.06))
      pane(b, 'x', 0.25, -0.15, 0.17)
      pane(b, 'y', 0.19, -0.18, 0.17)
      pane(b, 'y', 0.19, 0.1, 0.17)
      roof(b, -0.03, -0.04, 0.35, 0.56, 0.46, 0.27, 'x', c)
      pane(b, 'x', 0.25, -0.04, 0.42, 0.08, 0.08)
      b.smoke([-0.2, -0.14, 0.75])
      flowers(b, 0.16, 0.3, [c, '#ffffff', '#ffd45e'], seed)
      b.solid(ball(-0.24, 0.29, 0.05, 0.075, 0.9), LEAF)
    },
  },
  tower: {
    label: 'Clock tower',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.62, 0.62, 0.05), STONE)
      b.solid(box(0, 0, 0.05, 0.5, 0.5, 0.08), mix(STONE, '#ffffff', 0.3))
      b.solid(box(0, 0, 0.13, 0.36, 0.36, 0.92), WALL)
      for (const [x, y] of [[0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) b.solid(box(x, y, 0.13, 0.055, 0.055, 0.92), STONE, { cast: false })
      b.at(0, 0, 0.13, 1, () => door(b, 'x', 0.18, 0, 0.12, 0.22, c))
      pane(b, 'x', 0.18, 0, 0.52, 0.08, 0.16)
      pane(b, 'y', 0.18, 0, 0.3, 0.08, 0.16)
      pane(b, 'y', 0.18, 0, 0.55, 0.08, 0.13)
      for (const side of /** @type {const} */ (['x', 'y'])) {
        b.flat(side, 0.185, [{ points: disc(0, 0.9, 0.125), colour: c }, { points: disc(0, 0.9, 0.1), colour: b.light.night ? GLOW : '#ffffff', glow: b.light.night }])
        const at = /** @type {import('./mesh.js').Vec} */ (side === 'x' ? [0.195, 0, 0.9] : [0, 0.195, 0.9])
        b.spin(at, side, 60, [{ points: rect(-0.008, 0.008, 0, 0.08), colour: '#2c2f45' }])
        b.spin(at, side, 720, [{ points: rect(-0.01, 0.01, 0, 0.055), colour: '#2c2f45' }])
      }
      b.solid(box(0, 0, 1.05, 0.46, 0.46, 0.06), STONE)
      spire(b, 0, 0, 1.11, 0.32, 0.5, c, 4)
      flag(b, 0, 0, 1.6, 0.16, '#ffffff')
    },
  },
  lighthouse: {
    label: 'Lighthouse',
    paint(b, c) {
      b.solid(blob(0, 0, 0, 0.4, 0.28, 2, 0.1), '#9a8f94')
      b.solid(cone(0, 0, 0.06, 0.3, 0.28, 0.08, 14), STONE)
      for (let i = 0; i < 5; i++) b.solid(cone(0, 0, 0.14 + i * 0.2, 0.23 - i * 0.02, 0.21 - i * 0.02, 0.2, 16), i % 2 ? '#ffffff' : c)
      b.at(0, 0, 0.13, 1, () => door(b, 'x', 0.225, 0, 0.11, 0.2))
      pane(b, 'y', 0.2, 0.02, 0.48, 0.07, 0.1)
      pane(b, 'x', 0.175, 0.02, 0.78, 0.06, 0.09)
      b.solid(cone(0, 0, 1.14, 0.2, 0.2, 0.035, 16), DARK)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        b.line([Math.cos(a) * 0.19, Math.sin(a) * 0.19, 1.17], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 1.25], 0.012, DARK)
      }
      b.beam([0, 0, 1.27])
      b.halo([0, 0, 1.27], 1.4)
      b.solid(cone(0, 0, 1.175, 0.11, 0.11, 0.18, 10), '#ffe9a0', { glow: b.light.night })
      spire(b, 0, 0, 1.355, 0.16, 0.17, c, 12, 2)
      b.line([0, 0, 1.52], [0, 0, 1.6], 0.014, DARK)
    },
  },
  windmill: {
    label: 'Windmill',
    paint(b, c, seed) {
      b.solid(cone(0, 0, 0, 0.36, 0.34, 0.09, 10), STONE)
      b.solid(cone(0, 0, 0.09, 0.3, 0.19, 0.78, 10), WALL)
      b.at(0, 0, 0.09, 1, () => door(b, 'x', 0.285, 0))
      pane(b, 'x', 0.225, 0, 0.52, 0.09, 0.12)
      b.solid(cone(0, 0, 0.42, 0.262, 0.262, 0.03, 12), WOOD)
      dome(b, 0, 0, 0.87, 0.21, c, 1.05, 10)
      const at = /** @type {import('./mesh.js').Vec} */ ([0, 0.3, 0.92])
      b.line([0, 0.12, 0.92], at, 0.05, WOOD)
      const blades = [0, 1, 2, 3].flatMap((i) => {
        const turn = (/** @type {[number, number][]} */ ps) => ps.map(([x, y]) => /** @type {[number, number]} */ (i === 0 ? [x, y] : i === 1 ? [-y, x] : i === 2 ? [-x, -y] : [y, -x]))
        return [{ points: turn(rect(0.012, 0.13, 0.1, 0.62)), colour: '#fffaf0' }, { points: turn(rect(-0.014, 0.014, 0, 0.64)), colour: WOOD }, ...[0.22, 0.36, 0.5].map((h) => ({ points: turn(rect(0.012, 0.13, h, h + 0.016)), colour: WOOD }))]
      })
      b.spin(at, 'y', 9, [...blades, { points: disc(0, 0, 0.045, 8), colour: DARK }])
      b.solid(ball(0.27, 0.22, 0.05, 0.08, 0.8), '#e8c46a')
      flowers(b, -0.28, 0.24, [c, '#ffffff'], seed)
    },
  },
  cafe: {
    label: 'Café',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.86, 0.86, 0.02), '#e8d6bf', { cast: false })
      b.at(-0.1, -0.12, 0.02, 1, () => {
        b.solid(box(0, 0, 0, 0.58, 0.46, 0.42), WALL)
        b.solid(box(0, 0, 0.42, 0.64, 0.52, 0.05), c)
        b.solid(box(0, 0, 0.47, 0.54, 0.42, 0.03), '#e9e2da', { cast: false })
        door(b, 'x', 0.29, -0.12, 0.12, 0.26, c)
        pane(b, 'x', 0.29, 0.09, 0.09, 0.14, 0.18)
        pane(b, 'y', 0.23, -0.16, 0.08, 0.17, 0.18)
        pane(b, 'y', 0.23, 0.1, 0.08, 0.2, 0.18)
        for (let i = 0; i < 7; i++) {
          const x = -0.28 + i * 0.08
          b.solid([panel([[x, 0.23, 0.38], [x + 0.08, 0.23, 0.38], [x + 0.08, 0.4, 0.28], [x, 0.4, 0.28]])], i % 2 ? '#ffffff' : c, { cast: i === 0 || i === 6 })
        }
        // A cup on the roof, so you can find it.
        b.solid(cone(0.05, 0.02, 0.5, 0.07, 0.1, 0.14, 12), '#ffffff')
        b.solid([panel(ring(0.05, 0.02, 0.638, 0.085, 12))], '#6b4532', { cast: false })
        b.smoke([0.05, 0.02, 0.66], 0.8)
      })
      for (const [x, y] of [[0.3, 0.3], [-0.12, 0.36]]) {
        b.solid(cone(x, y, 0.02, 0.014, 0.014, 0.34, 6), WOOD)
        b.solid(cone(x, y, 0.12, 0.08, 0.08, 0.018, 10), '#ffffff')
        spire(b, x, y, 0.3, 0.17, 0.1, c, 8, 2)
      }
      lamp(b, 0.36, -0.1)
    },
  },
  observatory: {
    label: 'Observatory',
    paint(b, c) {
      b.solid(cone(0, 0, 0, 0.42, 0.42, 0.05, 16), STONE)
      b.solid(cone(0, 0, 0.05, 0.36, 0.35, 0.36, 16), WALL)
      b.at(0, 0, 0.05, 1, () => door(b, 'x', 0.355, 0))
      pane(b, 'y', 0.35, 0, 0.18)
      b.solid(cone(0, 0, 0.41, 0.385, 0.385, 0.05, 16), STONE)
      dome(b, 0, 0, 0.46, 0.35, c, 1, 16)
      // The open slit with the telescope looking out.
      b.solid([panel([[0.335, -0.06, 0.52], [0.335, 0.06, 0.52], [0.16, 0.06, 0.79], [0.16, -0.06, 0.79]], [1, 0, 1])], '#2c2f45', { cast: false })
      b.line([0.1, 0, 0.6], [0.42, 0, 0.86], 0.09, '#dfe4ee')
      b.line([0.38, 0, 0.828], [0.44, 0, 0.876], 0.11, DARK)
      tree(b, -0.28, 0.32, 0.55, LEAF, 1)
    },
  },
  garden: {
    label: 'Garden',
    paint(b, c, seed) {
      fence(b, 0.42)
      b.solid(box(0, 0, 0, 0.14, 0.8, 0.012), '#e9d7b4', { cast: false })
      const petals = [[c, '#ffffff'], ['#ffd45e', c], ['#ef86a8', '#ffffff'], [c, '#ffd45e']]
      ;[[-0.23, -0.2], [0.23, -0.2], [-0.23, 0.2], [0.23, 0.2]].forEach(([x, y], i) => {
        b.solid(box(x, y, 0, 0.29, 0.31, 0.055), WOOD)
        b.solid(box(x, y, 0.055, 0.25, 0.27, 0.02), '#6b4b39', { cast: false })
        b.bunch(() => { for (let j = 0; j < 9; j++) {
          const [fx, fy] = [x - 0.08 + (j % 3) * 0.08, y - 0.09 + Math.floor(j / 3) * 0.09]
          b.solid(cone(fx, fy, 0.07, 0.03, 0, 0.07, 5), LEAF, { cast: false })
          b.solid(ball(fx, fy, 0.15, 0.032, 0.9, j + seed), petals[i][j % 2], { cast: false })
        } })
      })
      b.solid(cone(0, 0, 0, 0.09, 0.07, 0.16, 8), STONE)
      b.solid(cone(0, 0, 0.16, 0.06, 0.11, 0.04, 10), STONE)
      b.solid([panel(ring(0, 0, 0.202, 0.09, 10))], '#7fd3ee', { cast: false })
    },
  },
  forest: {
    label: 'Little forest',
    paint(b, c, seed) {
      pine(b, -0.26, -0.24, 1.15)
      tree(b, 0.18, -0.26, 1.05, c, seed)
      pine(b, 0.36, -0.02, 0.8)
      tree(b, -0.28, 0.16, 0.95, LEAF, seed + 2)
      b.solid(cone(0.04, 0.08, 0, 0.018, 0.014, 0.07, 6), WALL)
      b.solid(ball(0.04, 0.08, 0.075, 0.045, 0.7), '#f4715c', { cast: false })
      pine(b, 0.16, 0.28, 1)
      b.solid(blob(-0.08, 0.36, 0.02, 0.07, 0.7, 3, 0.1), STONE)
    },
  },
  tent: {
    label: 'Camp',
    paint(b, c) {
      pine(b, -0.32, -0.3, 1.05)
      pine(b, 0.12, -0.36, 0.8)
      roof(b, -0.04, -0.04, 0, 0.48, 0.46, 0.4, 'x', c, { over: 0.02, wall: mix(c, '#ffffff', 0.35), rows: 5 })
      b.flat('x', 0.206, [{ points: [[-0.13, 0], [0.05, 0], [-0.04, 0.28]], colour: b.light.night ? GLOW : '#5a4a42', glow: b.light.night }])
      for (let i = 0; i < 6; i++) b.solid(ball(0.3 + Math.cos(i) * 0.075, 0.24 + Math.sin(i) * 0.075, 0.015, 0.028, 0.8, i), STONE, { cast: false })
      b.halo([0.3, 0.24, 0.06], 1.3)
      b.flame([0.3, 0.24, 0.02])
      b.smoke([0.3, 0.24, 0.2], 0.7)
      b.solid(turned(0.1, 0.36, 0, 0.2, 0.06, 0.055, 0.5), WOOD)
    },
  },
  castle: {
    label: 'Castle',
    paint(b, c) {
      const wall = '#d9d3cf'
      b.solid(box(0, 0, 0, 0.62, 0.62, 0.32), wall)
      for (let i = 0; i < 5; i++) {
        b.solid(box(0.3, -0.2 + i * 0.1, 0.32, 0.03, 0.05, 0.05), wall, { cast: false })
        b.solid(box(-0.2 + i * 0.1, 0.3, 0.32, 0.05, 0.03, 0.05), wall, { cast: false })
      }
      const turret = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ h) => {
        b.solid(cone(x, y, 0, 0.12, 0.11, h, 10), mix(wall, '#ffffff', 0.25))
        b.solid(cone(x, y, h, 0.14, 0.14, 0.05, 10), wall)
        spire(b, x, y, h + 0.05, 0.145, 0.26, c, 10, 3)
      }
      turret(-0.3, -0.3, 0.5)
      b.solid(box(-0.05, -0.05, 0.32, 0.3, 0.3, 0.42), wall)
      pane(b, 'x', 0.1, -0.05, 0.5, 0.07, 0.12)
      pane(b, 'y', 0.1, -0.05, 0.5, 0.07, 0.12)
      spire(b, -0.05, -0.05, 0.74, 0.25, 0.34, c, 4, 4)
      flag(b, -0.05, -0.05, 1.06, 0.2, GLOW)
      turret(0.3, -0.3, 0.5)
      turret(-0.3, 0.3, 0.5)
      b.flat('x', 0.315, [{ points: [[-0.09, 0], [0.09, 0], [0.09, 0.14], [0.05, 0.2], [-0.05, 0.2], [-0.09, 0.14]], colour: '#5a3d30' }, ...[-0.05, 0, 0.05].map((a) => ({ points: rect(a - 0.006, a + 0.006, 0, 0.18), colour: GLOW }))])
      pane(b, 'y', 0.31, 0, 0.12, 0.07, 0.11)
      turret(0.3, 0.3, 0.5)
    },
  },
  wheel: {
    label: 'Ferris wheel',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.82, 0.5, 0.05), WOOD)
      const hub = 0.68
      for (const x of [-0.2, 0.2]) b.line([x, -0.12, 0.05], [0, -0.12, hub], 0.035, DARK)
      const at = (/** @type {number} */ i, /** @type {number} */ r) => /** @type {[number, number]} */ ([Math.cos((i / 8) * Math.PI * 2) * r, Math.sin((i / 8) * Math.PI * 2) * r])
      const bar = (/** @type {[number, number]} */ p, /** @type {[number, number]} */ q, /** @type {number} */ w) => {
        const n = Math.hypot(q[0] - p[0], q[1] - p[1])
        const [nx, ny] = [(-(q[1] - p[1]) / n) * w, ((q[0] - p[0]) / n) * w]
        return /** @type {[number, number][]} */ ([[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]])
      }
      const colours = [c, GLOW, '#ffffff', '#4c97e8']
      b.spin([0, 0, hub], 'y', 24, [
        ...Array.from({ length: 8 }, (_, i) => ({ points: bar([0, 0], at(i, 0.5), 0.009), colour: '#eef1f7' })),
        ...Array.from({ length: 8 }, (_, i) => ({ points: bar(at(i, 0.5), at(i + 1, 0.5), 0.014), colour: '#ffffff' })),
        ...Array.from({ length: 8 }, (_, i) => ({ points: bar(at(i, 0.34), at(i + 1, 0.34), 0.007), colour: '#dfe4ee' })),
        ...Array.from({ length: 8 }, (_, i) => ({ points: disc(...at(i, 0.5), 0.075, 10), colour: colours[i % 4], glow: b.light.night })),
        { points: disc(0, 0, 0.05, 10), colour: DARK },
      ])
      for (const x of [-0.2, 0.2]) b.line([x, 0.14, 0.05], [0, 0.14, hub], 0.035, c)
      b.solid(box(0.32, 0.16, 0.05, 0.13, 0.13, 0.15), WALL)
      spire(b, 0.32, 0.16, 0.2, 0.12, 0.1, c, 4, 2)
      b.halo([0, 0, hub], 1.8)
    },
  },
  rocket: {
    label: 'Rocket',
    paint(b, c) {
      b.solid(cone(0, 0, 0, 0.4, 0.38, 0.05, 8), '#8f93a3')
      b.flat('z', 0.052, [{ points: disc(0, 0, 0.28, 16), colour: GLOW }, { points: disc(0, 0, 0.23, 16), colour: '#8f93a3' }])
      for (const h of [0.15, 0.4, 0.65, 0.9]) b.line([-0.24, -0.24, h], [-0.02, -0.02, h], 0.018, '#c8503f')
      for (const [x, y] of [[-0.3, -0.2], [-0.2, -0.3]]) b.line([x, y, 0.05], [x, y, 1.05], 0.025, '#c8503f')
      b.move('hop', { at: [0, 0, 0], seconds: 16 }, () => {
        b.flame([0, 0, 0.17], -1.5)
        for (const [x, y] of [[-0.13, -0.13], [0.16, -0.05]]) b.solid(loft([[x - 0.02, y - 0.02, 0.1], [x + 0.02, y - 0.02, 0.1], [x + 0.02, y + 0.02, 0.1], [x - 0.02, y + 0.02, 0.1]], [[x * 0.6, y * 0.6, 0.42]]), c)
        b.solid(cone(0, 0, 0.14, 0.08, 0.13, 0.12, 12), DARK)
        b.solid(cone(0, 0, 0.24, 0.13, 0.15, 0.2, 14), '#ffffff')
        b.solid(cone(0, 0, 0.44, 0.15, 0.145, 0.06, 14), c)
        b.solid(cone(0, 0, 0.5, 0.145, 0.12, 0.26, 14), '#ffffff')
        b.solid(cone(0, 0, 0.76, 0.12, 0.07, 0.14, 14), c)
        b.solid(cone(0, 0, 0.9, 0.07, 0, 0.12, 14), c)
        b.flat('x', 0.14, [{ points: disc(0.02, 0.6, 0.055), colour: DARK }, { points: disc(0.02, 0.6, 0.038), colour: b.light.night ? GLOW : '#8fd6f2', glow: b.light.night }])
        b.solid(loft([[-0.02, 0.12, 0.1], [0.02, 0.12, 0.1], [0.02, 0.24, 0.08], [-0.02, 0.24, 0.08]], [[-0.012, 0.12, 0.42], [0.012, 0.12, 0.42], [0.012, 0.13, 0.42], [-0.012, 0.13, 0.42]]), c)
      })
      b.solid(box(0.3, 0.24, 0.05, 0.12, 0.1, 0.09), '#4c97e8')
    },
  },
  greenhouse: {
    label: 'Greenhouse',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.78, 0.56, 0.07), '#c08a6a')
      for (let i = 0; i < 5; i++) {
        b.solid(blob(-0.28 + i * 0.14, -0.08, 0.17, 0.09, 1.2, i, 0.08), i % 2 ? LEAF : '#3f8f5a', { cast: false })
        b.solid(ball(-0.24 + i * 0.13, 0.08, 0.13, 0.05, 1, i), i % 2 ? c : '#ffd45e', { cast: false })
      }
      const glass = mix('#bfe9f2', '#ffffff', 0.2)
      const bow = vault(0, 0.24, 0.74, 0.52, 0.22, 6)
      b.glass([...[panel([[-0.37, 0.26, 0.07], [0.37, 0.26, 0.07], [0.37, 0.26, 0.24], [-0.37, 0.26, 0.24]], [0, 1, 0]), panel([[0.37, -0.26, 0.07], [0.37, 0.26, 0.07], [0.37, 0.26, 0.24], [0.37, -0.26, 0.24]], [1, 0, 0])], ...bow, ...arch(0.37, 0, 0.24, 0.52, 0.22)], glass)
      b.bunch(() => { for (let i = 0; i <= 5; i++) {
        const x = -0.37 + i * 0.148
        for (let j = 0; j < 6; j++) {
          const p = (/** @type {number} */ k) => /** @type {import('./mesh.js').Vec} */ ([x, -Math.cos((k / 6) * Math.PI) * 0.262, 0.24 + Math.sin((k / 6) * Math.PI) * 0.222])
          if (j > 0) b.line(p(j), p(j + 1), 0.012, '#ffffff')
        }
        b.line([x, 0.262, 0.07], [x, 0.262, 0.24], 0.012, '#ffffff')
      } })
      b.line([-0.37, 0.262, 0.24], [0.37, 0.262, 0.24], 0.014, '#ffffff')
      b.line([0.372, -0.26, 0.24], [0.372, 0.26, 0.24], 0.014, '#ffffff')
      b.at(0, 0, 0.05, 1, () => door(b, 'x', 0.372, 0, 0.14, 0.25, c))
      b.halo([0, 0, 0.25], 1.6)
      b.solid(cone(0.32, 0.38, 0, 0.05, 0.06, 0.08, 8), '#c8704f')
      b.solid(ball(0.32, 0.38, 0.13, 0.07), LEAF)
    },
  },
  pagoda: {
    label: 'Pagoda',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.8, 0.8, 0.05), STONE)
      let z = 0.05
      for (const [w, h] of [[0.5, 0.24], [0.38, 0.2], [0.27, 0.18]]) {
        b.solid(box(0, 0, z, w, w, h), WALL)
        for (const s of [-1, 1]) {
          b.solid(box(w / 2, (s * w) / 2, z, 0.035, 0.035, h), '#b8402f', { cast: false })
          b.solid(box((s * w) / 2, w / 2, z, 0.035, 0.035, h), '#b8402f', { cast: false })
        }
        const lit = z < 0.1 ? 0.13 : 0.09
        pane(b, 'y', w / 2, 0, z + 0.06, lit, h - 0.12)
        if (z > 0.1) pane(b, 'x', w / 2, 0, z + 0.06, lit, h - 0.12)
        else b.at(0, 0, z, 1, () => door(b, 'x', w / 2, 0, 0.13, 0.19, '#b8402f'))
        z += h
        const r = w / 2 + 0.13
        b.solid(loft([[-r, -r, z + 0.02], [r, -r, z + 0.02], [r, r, z + 0.02], [-r, r, z + 0.02]], [[-r * 0.66, -r * 0.66, z + 0.06], [r * 0.66, -r * 0.66, z + 0.06], [r * 0.66, r * 0.66, z + 0.06], [-r * 0.66, r * 0.66, z + 0.06]]), c)
        b.solid(loft([[-r * 0.66, -r * 0.66, z + 0.06], [r * 0.66, -r * 0.66, z + 0.06], [r * 0.66, r * 0.66, z + 0.06], [-r * 0.66, r * 0.66, z + 0.06]], [[-0.08, -0.08, z + 0.14], [0.08, -0.08, z + 0.14], [0.08, 0.08, z + 0.14], [-0.08, 0.08, z + 0.14]]), mix(c, '#ffffff', 0.12), { cast: false })
        z += 0.1
      }
      b.line([0, 0, z], [0, 0, z + 0.2], 0.025, GLOW)
      b.solid(ball(0, 0, z + 0.2, 0.035), GLOW)
      for (const [x, y] of [[0.34, 0.34], [0.34, -0.34], [-0.34, 0.34]]) {
        b.solid(box(x, y, 0.05, 0.06, 0.06, 0.1), STONE)
        b.solid(cone(x, y, 0.15, 0.06, 0, 0.05, 4), DARK, { cast: false })
        b.halo([x, y, 0.13], 0.7)
      }
    },
  },
  treehouse: {
    label: 'Treehouse',
    paint(b, c, seed) {
      b.solid(cone(0, 0, 0, 0.17, 0.1, 0.2, 9), '#8a5f42')
      b.solid(cone(0, 0, 0.2, 0.1, 0.08, 0.5, 9), '#8a5f42')
      b.solid(blob(-0.12, -0.16, 0.86, 0.3, 0.85, seed, 0.08), '#4b9355')
      b.solid(blob(0.2, -0.2, 0.8, 0.22, 0.85, seed + 1, 0.08), '#57a35c')
      b.solid(box(0.02, 0.02, 0.4, 0.56, 0.56, 0.035), WOOD)
      for (const [x, y] of [[0.26, -0.2], [0.26, 0.26], [-0.2, 0.26]]) b.line([x, y, 0.41], [x * 0.3, y * 0.3, 0.2], 0.03, WOOD)
      b.at(0.02, 0.02, 0.435, 1, () => {
        b.solid(box(0, 0, 0, 0.36, 0.34, 0.24), mix(WOOD, '#ffffff', 0.3))
        door(b, 'x', 0.18, 0.02, 0.1, 0.18, c)
        pane(b, 'y', 0.17, 0, 0.07, 0.12, 0.11)
        roof(b, 0, 0, 0.24, 0.36, 0.34, 0.18, 'x', c, { wall: mix(WOOD, '#ffffff', 0.3), rows: 3 })
      })
      for (let i = 0; i <= 5; i++) b.line([0.3, 0.2, i * 0.08], [0.3, 0.29, i * 0.08], 0.014, WALL)
      for (const y of [0.2, 0.29]) b.line([0.3, y, 0], [0.3, y, 0.42], 0.014, WALL)
      b.solid(blob(-0.3, 0.02, 0.74, 0.19, 0.85, seed + 2, 0.08), '#66b265')
      b.solid(blob(-0.02, 0, 1.02, 0.2, 0.8, seed + 3, 0.08), '#6dbb69')
      b.move('sway', { at: [-0.2, 0.3, 0.4], seconds: 2.6, amount: 2 }, () => {
        b.line([-0.24, 0.3, 0.4], [-0.24, 0.3, 0.1], 0.01, WALL)
        b.line([-0.12, 0.3, 0.4], [-0.12, 0.3, 0.1], 0.01, WALL)
        b.solid(box(-0.18, 0.3, 0.085, 0.16, 0.06, 0.02), c, { cast: false })
      })
    },
  },
  barn: {
    label: 'Barn',
    paint(b, c, seed) {
      b.solid(cone(-0.3, -0.24, 0, 0.13, 0.13, 0.6, 12), '#dfe4ee')
      dome(b, -0.3, -0.24, 0.6, 0.13, '#9aa3b8', 0.9, 12)
      b.at(0.08, -0.08, 0, 1, () => {
        b.solid(box(0, 0, 0, 0.52, 0.5, 0.26), c)
        b.solid(arch(0.26, 0, 0.26, 0.5, 0.26, 8), c)
        b.solid(vault(0, 0.262, 0.58, 0.56, 0.28, 8), '#7d5a4a')
        b.flat('x', 0.264, [
          { points: rect(-0.12, 0.12, 0, 0.25), colour: '#ffffff' }, { points: rect(-0.105, 0.105, 0, 0.235), colour: mix(c, '#5a2a2a', 0.3) },
          { points: [[-0.105, 0], [-0.085, 0], [0.105, 0.235], [0.085, 0.235]], colour: '#ffffff' }, { points: [[0.105, 0], [0.085, 0], [-0.105, 0.235], [-0.085, 0.235]], colour: '#ffffff' },
          { points: disc(0, 0.37, 0.05), colour: '#ffffff' }, { points: disc(0, 0.37, 0.035), colour: b.light.night ? GLOW : '#5a3d30', glow: b.light.night },
        ])
        pane(b, 'y', 0.25, -0.1, 0.09, 0.1, 0.1)
        pane(b, 'y', 0.25, 0.12, 0.09, 0.1, 0.1)
      })
      // The cow.
      b.move('nod', { at: [-0.16, 0.32, 0.1], seconds: 3, delay: seed * 3 }, () => {
        for (const [x, y] of [[-0.24, 0.29], [-0.24, 0.35], [-0.1, 0.29], [-0.1, 0.35]]) b.line([x, y, 0], [x, y, 0.07], 0.02, '#ffffff')
        b.solid(box(-0.17, 0.32, 0.06, 0.2, 0.1, 0.1), '#ffffff')
        b.flat('y', 0.375, [{ points: disc(-0.21, 0.12, 0.028, 7), colour: '#3a3346' }, { points: disc(-0.13, 0.1, 0.022, 7), colour: '#3a3346' }])
        b.solid(box(-0.04, 0.32, 0.12, 0.07, 0.07, 0.07), '#ffffff')
        b.solid(box(-0.003, 0.32, 0.12, 0.015, 0.06, 0.035), '#f2a7a0', { cast: false })
      })
      for (const [x, y] of [[0.3, 0.3], [0.16, 0.36]]) b.solid(turned(x, y, 0, 0.12, 0.09, 0.09, x * 4), '#e8c46a')
    },
  },
  chai: {
    label: 'Chai stall',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.84, 0.84, 0.018), '#dcc3a0', { cast: false })
      for (const [x, y] of [[-0.3, -0.26], [0.22, -0.26]]) b.solid(box(x, y, 0, 0.035, 0.035, 0.5), WOOD)
      b.solid(box(-0.04, -0.27, 0.05, 0.5, 0.03, 0.4), mix(c, '#ffffff', 0.4))
      // Counter painted like a Karachi truck.
      b.solid(box(-0.04, 0.02, 0, 0.56, 0.2, 0.22), '#2f7fb8')
      const petals = [c, GLOW, '#ffffff', '#ef86a8']
      b.flat('y', 0.123, [
        { points: rect(-0.31, 0.23, 0.19, 0.22), colour: GLOW }, { points: rect(-0.31, 0.23, 0, 0.025), colour: c },
        ...[-0.22, -0.04, 0.14].flatMap((x, i) => [...[0, 1, 2, 3, 4, 5].map((k) => ({ points: disc(x + Math.cos(k * 1.047) * 0.036, 0.108 + Math.sin(k * 1.047) * 0.036, 0.021, 7), colour: petals[(i + k) % 2 ? 0 : 2] })), { points: disc(x, 0.108, 0.022, 8), colour: GLOW }]),
        ...[-0.13, 0.05].map((x) => ({ points: /** @type {[number, number][]} */ ([[x, 0.05], [x + 0.03, 0.108], [x, 0.166], [x - 0.03, 0.108]]), colour: '#ef86a8' })),
      ])
      b.flat('x', 0.243, [{ points: disc(0.02, 0.11, 0.06, 8), colour: GLOW }, { points: disc(0.02, 0.11, 0.04, 8), colour: c }])
      b.solid(cone(-0.2, 0.02, 0.22, 0.07, 0.055, 0.09, 10), '#b9bfcc')
      b.solid(ball(-0.2, 0.02, 0.32, 0.022), DARK, { cast: false })
      b.smoke([-0.2, 0.02, 0.33], 0.9)
      for (const x of [-0.05, 0.02, 0.09]) b.solid(cone(x, 0.05, 0.22, 0.018, 0.024, 0.045, 8), '#d9935a', { cast: false })
      for (const [x, y] of [[-0.3, 0.2], [0.22, 0.2]]) b.solid(box(x, y, 0, 0.03, 0.03, 0.46), WOOD)
      for (let i = 0; i < 6; i++) {
        const x = -0.36 + i * 0.107
        b.solid([panel([[x, -0.32, 0.6], [x + 0.107, -0.32, 0.6], [x + 0.107, 0.3, 0.46], [x, 0.3, 0.46]])], i % 2 ? '#ffffff' : c, { cast: i === 0 || i === 5 })
        b.solid([panel([[x, 0.3, 0.46], [x + 0.107, 0.3, 0.46], [x + 0.0535, 0.3, 0.4]], [0, 1, 0])], i % 2 ? '#ffffff' : c, { cast: false })
      }
      b.halo([0, 0.2, 0.36], 1.5)
      b.at(0.14, 0.3, 0.018, 1, () => person(b, '#ffffff', '#b97b56', '#2c2230'))
      b.solid(turned(-0.2, 0.36, 0.06, 0.26, 0.09, 0.03, 0), WOOD)
      for (const x of [-0.3, -0.1]) b.line([x, 0.36, 0], [x, 0.36, 0.06], 0.02, WOOD)
    },
  },
  office: {
    label: 'Skyscraper',
    paint(b, c, seed) {
      const glass = mix(c, '#33415f', 0.45)
      b.solid(box(0, 0, 0, 0.72, 0.72, 0.04), STONE)
      const block = (/** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ floors) => {
        const h = floors * 0.13
        b.solid(box(0, 0, z, w, w, h), glass)
        const n = Math.round(w / 0.095)
        for (const side of /** @type {const} */ (['x', 'y'])) {
          b.flat(side, w / 2 + 0.004, Array.from({ length: floors * n }, (_, i) => {
            const [col, row] = [i % n, Math.floor(i / n)]
            const a = -w / 2 + (w / n) * (col + 0.5)
            const lit = b.light.night && Math.sin(i * 12.9 + seed * 50 + (side === 'x' ? 3 : 0)) > -0.2
            return { points: rect(a - (w / n) * 0.36, a + (w / n) * 0.36, z + row * 0.13 + 0.03, z + row * 0.13 + 0.11), colour: lit ? GLOW : mix(c, '#dff2ff', b.light.night ? 0.05 : 0.62), glow: lit }
          }))
        }
        b.solid(box(0, 0, z + h, w + 0.03, w + 0.03, 0.025), '#f3f0ec')
        return z + h + 0.025
      }
      let z = block(0.04, 0.54, 5)
      z = block(z, 0.38, 4)
      b.solid(box(-0.08, -0.08, z, 0.12, 0.12, 0.07), '#b9bfcc')
      b.line([0.06, 0.02, z], [0.06, 0.02, z + 0.26], 0.018, DARK)
      b.solid(ball(0.06, 0.02, z + 0.27, 0.02), '#ff6257', { glow: true, cast: false })
      b.at(0, 0, 0.04, 1, () => door(b, 'x', 0.272, 0, 0.16, 0.14, '#ffffff'))
      b.solid(ball(0.3, 0.3, 0.08, 0.07), LEAF)
      b.solid(ball(0.3, -0.28, 0.08, 0.07), LEAF)
    },
  },
  fountain: {
    label: 'Fountain',
    paint(b, c) {
      b.solid(cone(0, 0, 0, 0.44, 0.44, 0.02, 16), '#e4d4c0', { cast: false })
      b.solid(cone(0, 0, 0.02, 0.34, 0.36, 0.1, 16), STONE)
      b.solid([panel(ring(0, 0, 0.121, 0.31, 16))], '#5cc4e8', { cast: false })
      b.solid(cone(0, 0, 0.12, 0.07, 0.05, 0.2, 10), STONE)
      b.solid(cone(0, 0, 0.32, 0.06, 0.18, 0.06, 14), mix(STONE, '#ffffff', 0.3))
      b.solid([panel(ring(0, 0, 0.381, 0.155, 14))], '#7fd8f2', { cast: false })
      b.solid(cone(0, 0, 0.38, 0.03, 0.03, 0.12, 8), c)
      b.solid(ball(0, 0, 0.53, 0.05), c)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3
        b.jet([0, 0, 0.56], [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.13], i)
      }
      for (const [x, y] of [[0.36, 0.02], [0.02, 0.38], [-0.34, 0.24]]) lamp(b, x, y, 0.26)
    },
  },
  carousel: {
    label: 'Merry-go-round',
    paint(b, c) {
      b.solid(cone(0, 0, 0, 0.42, 0.42, 0.05, 16), mix(c, '#ffffff', 0.55))
      b.solid(cone(0, 0, 0.05, 0.1, 0.1, 0.4, 10), GLOW)
      const colours = ['#ffffff', '#8472e0', '#4c97e8', '#ef86a8', '#2fb0a5', '#f7b538']
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4
        const [x, y] = [Math.cos(a) * 0.29, Math.sin(a) * 0.29]
        b.line([x, y, 0.05], [x, y, 0.46], 0.014, GLOW)
        b.move('bob', { at: [x, y, 0.2], seconds: 1.6, delay: i * 0.5, amount: 0.7 }, () => {
          b.solid(turned(x, y, 0.17, 0.13, 0.05, 0.06, a + Math.PI / 2), colours[i], { cast: false })
          const [hx, hy] = [x + Math.cos(a + Math.PI / 2) * 0.075, y + Math.sin(a + Math.PI / 2) * 0.075]
          b.solid(turned(hx, hy, 0.2, 0.045, 0.04, 0.08, a + Math.PI / 2), colours[i], { cast: false })
        })
      }
      for (let i = 0; i < 12; i++) {
        const [a0, a1] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
        const p = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ z) => /** @type {import('./mesh.js').Vec} */ ([Math.cos(a) * r, Math.sin(a) * r, z])
        b.solid([panel([p(a0, 0.43, 0.47), p(a1, 0.43, 0.47), [0, 0, 0.74]])], i % 2 ? '#ffffff' : c)
        b.solid([panel([p(a0, 0.43, 0.47), p(a1, 0.43, 0.47), p((a0 + a1) / 2, 0.43, 0.41)], [Math.cos(a0), Math.sin(a0), 0])], i % 2 ? c : '#ffffff', { cast: false })
      }
      b.halo([0, 0, 0.4], 1.7)
      flag(b, 0, 0, 0.73, 0.16, GLOW)
    },
  },
  pond: {
    label: 'Duck pond',
    paint(b, c, seed) {
      b.solid([panel(Array.from({ length: 14 }, (_, i) => /** @type {import('./mesh.js').Vec} */ ([Math.cos((i / 14) * 6.283) * (0.4 + Math.sin(i * 2.3) * 0.04), Math.sin((i / 14) * 6.283) * (0.37 + Math.cos(i * 1.9) * 0.04), 0.008])))], '#e7d6ad', { cast: false })
      b.solid([panel(Array.from({ length: 14 }, (_, i) => /** @type {import('./mesh.js').Vec} */ ([Math.cos((i / 14) * 6.283) * (0.35 + Math.sin(i * 2.3) * 0.04), Math.sin((i / 14) * 6.283) * (0.32 + Math.cos(i * 1.9) * 0.04), 0.012])))], '#55bfe4', { cast: false })
      for (const [x, y, h] of [[-0.3, -0.2, 0.22], [-0.25, -0.26, 0.28], [-0.2, -0.29, 0.2]]) {
        b.line([x, y, 0], [x, y, h], 0.014, LEAF)
        b.solid(cone(x, y, h - 0.02, 0.018, 0.018, 0.07, 6), '#8a5f42', { cast: false })
      }
      for (const [x, y] of [[0.18, -0.14], [-0.14, 0.2]]) b.solid([panel(ring(x, y, 0.016, 0.06, 9))], '#4c9c57', { cast: false })
      b.solid(ball(0.18, -0.14, 0.035, 0.03, 0.8), '#ef86a8', { cast: false })
      const duck = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s, /** @type {string} */ colour, /** @type {number} */ delay) =>
        b.move('drift', { at: [x, y, 0], seconds: 5, delay }, () => b.at(x, y, 0.012, s, () => {
          b.solid(ball(0, 0, 0.05, 0.08, 0.7), colour, { cast: false })
          b.solid(cone(-0.09, 0, 0.05, 0.03, 0, 0.05, 5), colour, { cast: false })
          b.solid(ball(0.05, 0, 0.13, 0.045), colour, { cast: false })
          b.solid(box(0.1, 0, 0.115, 0.04, 0.035, 0.015), '#ff9d3c', { cast: false })
        }))
      duck(0, 0.02, 1, c, seed * 4)
      duck(-0.12, 0.08, 0.6, '#ffe28a', seed * 4 + 0.4)
      duck(-0.02, 0.18, 0.6, '#ffe28a', seed * 4 + 0.8)
      b.solid(blob(0.34, 0.2, 0.02, 0.08, 0.7, 2, 0.1), STONE)
    },
  },
  radio: {
    label: 'Radio tower',
    paint(b, c) {
      b.solid(box(0, 0, 0, 0.6, 0.6, 0.04), STONE)
      const H = 1.35
      const w = (/** @type {number} */ z) => 0.2 * (1 - z / H) + 0.025
      b.bunch(() => { for (let i = 0; i < 6; i++) {
        const [z0, z1] = [0.04 + (i / 6) * H, 0.04 + ((i + 1) / 6) * H]
        const [r0, r1] = [w(z0), w(z1)]
        const colour = i % 2 ? '#ffffff' : c
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.line([x * r0, y * r0, z0], [x * r1, y * r1, z1], 0.026, colour)
        b.line([r0, -r0, z0], [r1, r1, z1], 0.014, colour)
        b.line([-r0, r0, z0], [r1, r1, z1], 0.014, colour)
        b.line([r1, -r1, z1], [r1, r1, z1], 0.016, colour)
        b.line([-r1, r1, z1], [r1, r1, z1], 0.016, colour)
      } })
      b.line([0, 0, H], [0, 0, H + 0.2], 0.022, DARK)
      b.solid(ball(0, 0, H + 0.22, 0.03), '#ff6257', { glow: true, cast: false })
      b.waves([0, 0, H + 0.22])
      b.line([0.1, 0.05, 0.82], [0.17, 0.08, 0.84], 0.03, DARK)
      b.flat('x', 0.19, [{ points: disc(0.08, 0.85, 0.1), colour: '#eef1f7' }, { points: disc(0.08, 0.85, 0.025), colour: DARK }])
      b.solid(box(0.18, -0.2, 0.04, 0.18, 0.16, 0.16), WALL)
      b.solid(box(0.18, -0.2, 0.2, 0.21, 0.19, 0.025), c)
      b.at(0.18, -0.2, 0.04, 1, () => door(b, 'x', 0.09, 0, 0.07, 0.12))
    },
  },
  stage: {
    label: 'Concert stage',
    paint(b, c) {
      b.solid(box(-0.06, -0.08, 0, 0.7, 0.62, 0.1), '#5b4a6e')
      b.solid(box(-0.36, -0.08, 0.1, 0.04, 0.6, 0.55), '#3d3454')
      b.solid(box(-0.06, -0.36, 0.1, 0.62, 0.04, 0.55), '#463c60')
      b.flat('y', -0.338, [{ points: disc(-0.04, 0.4, 0.17, 5), colour: GLOW, glow: b.light.night }])
      for (const [x, y] of [[0.27, -0.36], [-0.36, 0.2]]) b.solid(box(x, y, 0.1, 0.1, 0.1, 0.24), '#2c2f45')
      b.solid(cone(-0.12, -0.2, 0.1, 0.09, 0.09, 0.08, 10), c)
      b.solid(cone(-0.22, -0.12, 0.1, 0.05, 0.05, 0.06, 8), '#ffffff')
      for (const [x, y, s, d] of /** @type {const} */ ([[0.08, -0.06, c, 0], [-0.1, 0.06, '#4c97e8', 0.5]])) b.move('hop', { at: [x, y, 0.1], seconds: 0.9, delay: d, amount: 0.3 }, () => b.at(x, y, 0.1, 1.15, () => person(b, s, x > 0 ? '#e8b48c' : '#8a5a3c', '#2c2230')))
      b.line([0.3, 0.24, 0.1], [0.3, 0.24, 0.66], 0.03, DARK)
      b.line([0.3, -0.36, 0.62], [0.3, 0.24, 0.66], 0.03, DARK)
      b.line([-0.36, 0.24, 0.62], [0.3, 0.24, 0.66], 0.03, DARK)
      b.solid([panel([[-0.38, -0.38, 0.72], [0.33, -0.38, 0.72], [0.33, 0.26, 0.66], [-0.38, 0.26, 0.66]])], c)
      ;[-0.24, -0.08, 0.08, 0.24].forEach((x, i) => {
        b.solid(ball(x, 0.26, 0.63, 0.026), [GLOW, '#ef86a8', '#7fd8f2', '#ffffff'][i], { glow: b.light.night, cast: false })
        b.halo([x, 0.26, 0.62], 0.7)
      })
      for (const [x, y, s, d] of /** @type {const} */ ([[-0.2, 0.38, '#f7b538', 0], [0, 0.4, '#ef86a8', 0.3], [0.2, 0.36, '#2fb0a5', 0.6], [0.38, 0.12, '#ffffff', 0.2]])) b.move('hop', { at: [x, y, 0], seconds: 0.9, delay: d, amount: 0.35 }, () => b.at(x, y, 0, 1, () => person(b, s, '#c98f68', '#3a2a2a')))
    },
  },
  library: {
    label: 'Library',
    paint(b, c) {
      b.solid(box(0.02, 0, 0, 0.84, 0.74, 0.04), STONE)
      b.solid(box(0.02, 0, 0.04, 0.76, 0.66, 0.04), mix(STONE, '#ffffff', 0.35))
      b.solid(box(-0.08, 0, 0.08, 0.5, 0.56, 0.36), WALL)
      pane(b, 'y', 0.28, -0.22, 0.17, 0.09, 0.18)
      pane(b, 'y', 0.28, -0.06, 0.17, 0.09, 0.18)
      pane(b, 'y', 0.28, 0.09, 0.17, 0.09, 0.18)
      b.at(0, 0, 0.08, 1, () => door(b, 'x', 0.17, 0, 0.16, 0.26, c))
      for (const y of [-0.22, -0.075, 0.075, 0.22]) {
        b.solid(cone(0.3, y, 0.08, 0.034, 0.028, 0.34, 9), '#ffffff')
        b.solid(box(0.3, y, 0.41, 0.075, 0.075, 0.025), '#ffffff', { cast: false })
      }
      b.solid(box(0.02, 0, 0.44, 0.74, 0.62, 0.05), mix(STONE, '#ffffff', 0.35))
      roof(b, 0.02, 0, 0.49, 0.7, 0.58, 0.17, 'x', c, { over: 0.03, rows: 3 })
      // An open book on the gable.
      b.flat('x', 0.376, [{ points: [[0, 0.52], [0, 0.6], [-0.08, 0.58], [-0.08, 0.51]], colour: c }, { points: [[0, 0.52], [0, 0.6], [0.08, 0.58], [0.08, 0.51]], colour: mix(c, '#ffffff', 0.25) }])
    },
  },
}
