// Draws the pictures in the README. Run it after changing how something looks.
import fs from 'node:fs'
import path from 'node:path'
import { SvgBrush } from '../src/brush.js'
import { BUILDINGS } from '../src/buildings.js'
import { panel, project } from '../src/mesh.js'
import { CSS, SKIES, render } from '../src/render.js'
import { COLOURS, PLOTS } from '../src/world.js'

const out = path.join(import.meta.dirname, '../assets')
const ids = Object.keys(BUILDINGS)
const colours = Object.keys(COLOURS)
const plots = ids.map((building, i) => ({ plot: PLOTS[(i * 10 + 3) % PLOTS.length], building, colour: colours[(i * 5 + Math.floor(i / 6)) % 6], name: BUILDINGS[building].label }))
for (const sky of ['day', 'night']) fs.writeFileSync(path.join(out, `${sky}.svg`), render({ plots, sky }))

const across = 6
const b = new SvgBrush(SKIES.day)
ids.forEach((id, i) => {
  const [x, y] = [90 + (i % across) * 164, 128 + Math.floor(i / across) * 196]
  b.shadows = []
  const picture = b.capture(() => BUILDINGS[id].paint(b, COLOURS[/** @type {keyof typeof COLOURS} */ (colours[i % 6])], 0.3))
  const shadow = `<path fill="#2b2f66" fill-opacity=".24" d="${b.shadows.join('')}"/>`
  const lawn = b.capture(() => { for (const r of [0.56]) b.solid([panel([[-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0]])], '#8fce70', { cast: false }) })
  b.out.push(`<g transform="translate(${x} ${y})"><g transform="scale(1.5)">${lawn}${shadow}${picture}</g><text y="${project([0.56, 0.56, 0])[1] * 1.5 + 22}" text-anchor="middle" fill="#8b949e">${BUILDINGS[id].label}</text></g>`)
})
fs.writeFileSync(path.join(out, 'buildings.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 790" width="1000" height="790"><style>${CSS}${b.css()}</style><defs><radialGradient id="halo"/></defs><g stroke-width=".7" stroke-linejoin="round">${b.out.join('')}</g></svg>`)
