// Draws the pictures in the README. Run it after changing how something looks.
import fs from 'node:fs'
import path from 'node:path'
import { BUILDINGS } from '../src/buildings.js'
import { box, draw, project } from '../src/mesh.js'
import { COLOURS, SKIES, render } from '../src/render.js'

const out = path.join(import.meta.dirname, '../assets')
const plots = [
  ['B2', 'windmill', 'coral'], ['C6', 'lighthouse', 'coral'], ['F1', 'observatory', 'violet'], ['G5', 'tower', 'teal'],
  ['B4', 'house', 'sky'], ['F4', 'cafe', 'rose'], ['C2', 'house', 'marigold'], ['D2', 'forest', 'marigold'], ['B5', 'garden', 'rose'],
  ['F6', 'tent', 'coral'], ['F8', 'house', 'teal'], ['D7', 'cafe', 'teal'], ['G3', 'garden', 'marigold'], ['D1', 'house', 'violet'],
].map(([plot, building, colour]) => ({ plot, building, colour, name: building }))
for (const sky of ['day', 'night']) fs.writeFileSync(path.join(out, `${sky}.svg`), render({ plots, sky }))

const light = SKIES.day
const colours = Object.values(COLOURS)
const items = Object.values(BUILDINGS).map((b, i) => {
  const spot = { x: 0, y: 0, z: 0, colour: colours[i % colours.length], light, night: false, seed: 0.3 }
  const [cx, cy] = [80 + (i % 5) * 160 + (i > 4 ? 80 : 0), 112 + Math.floor(i / 5) * 178]
  return `<g transform="translate(${cx} ${cy})"><g transform="scale(1.35)" stroke-width=".7">${draw(box(0, 0, -0.14, 1, 1, 0.14), '#8dc870', light)}${b.draw(spot)}</g><text y="${project([0.5, 0.5, 0])[1] * 1.35 + 34}" text-anchor="middle">${b.label}</text></g>`
})
const css = '.r{animation:r 9s linear infinite}@keyframes r{to{transform:rotate(360deg)}}.s{opacity:0;animation:s 4.2s linear infinite}@keyframes s{15%{opacity:.75}100%{opacity:0;transform:translate(9px,-26px)}}.f{animation:f .7s ease-in-out infinite alternate}@keyframes f{to{transform:scaleY(1.35)}}path{stroke-linejoin:round}text{font:600 13px -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;fill:#8b949e}'
fs.writeFileSync(path.join(out, 'buildings.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360"><style>${css}</style>${items.join('')}</svg>`)
