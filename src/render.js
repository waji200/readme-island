// Paints the whole picture: sky, rock, land, everything on it, and what flies by.
import { SvgBrush, visible } from './brush.js'
import { BUILDINGS } from './buildings.js'
import { mix, noise, project, round, tint } from './mesh.js'
import { person } from './parts.js'
import { COLOURS, SIZE, TRACK, balloon, boat, crossing, grass, heightAt, islet, kind, mountain, nameOf, rails, rock, sides, station, wagon, water, wild } from './world.js'

/** @typedef {import('./world.js').Plot} Plot */
/** @typedef {{ plots: Plot[], sky?: string, title?: string, newest?: string | null, event?: { kind: string, by: string } | null }} Picture */

/** @type {Record<string, import('./mesh.js').Light>} */
export const SKIES = {
  dawn: { sun: [-0.5, 0.95, 0.72], light: '#ffe6d2', shade: '#9a8fc0', power: 1.12, night: false },
  day: { sun: [-0.42, 0.72, 1.05], light: '#ffffff', shade: '#8f9fd0', power: 1.1, night: false },
  dusk: { sun: [0.95, -0.12, 0.8], light: '#ffd9ae', shade: '#9079b4', power: 1.2, night: false },
  night: { sun: [-0.4, 0.6, 1], light: '#95a5ea', shade: '#434c8c', power: 1, night: true },
}
/** Which sky fits an hour of the day. @param {number} hour */
export const skyAt = (hour) => (hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night')

/** What visitors can make happen for a few hours. */
export const EVENTS = /** @type {const} */ ({ fireworks: 'Fireworks', rainbow: 'Rainbow', rain: 'Rain', snow: 'Snow', balloons: 'Balloons' })

const [LEFT, TOP, WIDTH, HEIGHT] = [-530, -222, 1060, 940]
/** Buildings are a little larger than life, so that they read well on a phone. */
export const GROW = 1.12

/** @param {Picture} picture @returns {string} */
export function render({ plots, sky = 'day', title = 'An island built by visitors', newest = null, event = null }) {
  const light = SKIES[sky] ?? SKIES.day
  const built = new Map(plots.filter((p) => BUILDINGS[p.building]).map((p) => [p.plot, p]))

  const land = new SvgBrush(light)
  /** Another brush with the same colours and stamps. */
  const brush = () => {
    const b = new SvgBrush(light)
    b.palette = land.palette
    b.stamps = land.stamps
    b.defs = land.defs
    return b
  }
  const everywhere = (/** @type {(b: SvgBrush, col: number, row: number) => void} */ paint) => land.bunch(() => { for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) paint(land, col, row) })
  for (const layer of [water, sides, grass, crossing, (/** @type {SvgBrush} */ b, /** @type {number} */ col, /** @type {number} */ row) => kind(col, row) === '=' && rails(b, col, row)]) everywhere(layer)

  const under = brush()
  rock(under)

  // Everything that stands up, row by row, so that nearer things cover farther ones.
  const top = brush()
  top.shadows = land.shadows
  mountain(top)
  const train = railway(top)
  /** @type {string[]} */
  const signs = []
  for (let row = 0; row < SIZE; row++) {
    for (const w of WALKERS) if (w.row === row) walker(top, w)
    for (let col = 0; col < SIZE; col++) {
      const k = kind(col, row)
      const plot = nameOf(col, row)
      const z = heightAt(col, row)
      if (k === '#') station(top)
      if (k === '=') top.out.push(train(col, row))
      if (k !== '.' && k !== '^') continue
      const owner = built.get(plot)
      top.at(col + 0.5, row + 0.5, z, owner ? GROW : 1, () => {
        if (!owner) return wild(top, col, row)
        top.out.push(`<g><title>${escape(owner.name)}</title>`)
        BUILDINGS[owner.building].paint(top, COLOURS[/** @type {keyof typeof COLOURS} */ (owner.colour)] ?? COLOURS.coral, noise(col, row))
        top.out.push('</g>')
      })
      if (owner?.url) signs.push(sign(col, row, z, owner.name, light))
      else if (owner && owner.name === newest) signs.push(sign(col, row, z, owner.name, light, true))
    }
    if (row === 6) boat(top)
  }

  const near = brush()
  const ropes = near.capture(() => bridge(near))
  near.move('bob', { at: [0, 0, 0], seconds: 6, delay: 2, amount: 1 }, () => near.at(...ISLET, 1, () => islet(near)))

  const air = brush()
  const place = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, /** @type {number} */ seconds, /** @type {string} */ a, /** @type {string} */ c) =>
    air.out.push(`<g transform="translate(${x} ${y})scale(${size})"><g class="up" style="animation-duration:${seconds}s;animation-delay:-${round(seconds / 3)}s">${air.capture(() => balloon(air, a, c))}</g></g>`)
  place(-438, 40, 1.35, 17, '#f4715c', '#fff1dc')
  place(452, 118, 1, 13, '#2fb0a5', '#ffd45e')
  if (event?.kind === 'balloons') {
    ;[[-330, -96, 0.85, '#8472e0', '#ffd45e'], [330, -70, 1.1, '#ef86a8', '#ffffff'], [-476, 250, 0.8, '#4c97e8', '#ffffff'], [214, -132, 0.7, '#f7b538', '#f4715c'], [-226, -30, 0.6, '#2fb0a5', '#ffffff']]
      .forEach(([x, y, k, a, c], i) => place(Number(x), Number(y), Number(k), 11 + i * 2, String(a), String(c)))
  }

  const front = [
    `<clipPath id="land"><path d="${outline()}"/></clipPath>`,
    `<path clip-path="url(#land)" fill-opacity="${light.night ? 0.34 : 0.26}" fill="${light.night ? '#0c1236' : '#2b2f66'}" d="${land.shadows.join('')}"/>`,
  ].join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LEFT} ${TOP} ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="${escape(title)}">` +
    `<title>${escape(title)}</title><style>${CSS}${train.css}${land.css()}</style><defs>${gradients(sky)}${land.defs.join('')}</defs>` +
    heavens(sky, light) + (event?.kind === 'rainbow' ? rainbow() : '') + plane(light, event, newest) + whale(light) +
    cloud(-330, 470, 1.25, light, 0) + cloud(300, -120, 0.62, light, -9) + cloud(-250, -150, 0.5, light, -14) + air.out.join('') +
    `<g stroke-width=".7" stroke-linejoin="round">${visible(under.out, [LEFT, TOP, WIDTH, HEIGHT]).join('')}${ropes}${land.out.join('')}${front}${waterfall(light)}${top.out.join('')}${near.out.join('')}${signs.join('')}</g>` +
    birds(light) + cloud(120, 640, 1.5, light, -16) + cloud(-190, 590, 1, light, -5) + cloud(455, 640, 1.05, light, -21) + (light.night ? fireflies() : '') + weather(event?.kind, light) + '</svg>'
  )
}

export const CSS =
  '.r{animation:r 9s linear infinite}@keyframes r{to{transform:rotate(360deg)}}' +
  '.s{opacity:0;animation:s 4.2s linear infinite}@keyframes s{0%{opacity:0;transform:none}15%{opacity:.75}100%{opacity:0;transform:translate(9px,-26px)}}' +
  '.w{animation:w 9s steps(1) infinite}@keyframes w{0%,82%{opacity:1}83%,92%{opacity:.25}93%{opacity:1}}' +
  '.q{animation:q 4s ease-in-out infinite alternate}@keyframes q{from{opacity:.1;transform:translateX(-4px)}to{opacity:.85;transform:translateX(5px)}}' +
  '.f{animation:f .5s ease-in-out infinite alternate}@keyframes f{to{transform:scaleY(1.3) skewX(5deg)}}' +
  '.v{stroke-dasharray:9 7;animation:v .9s linear infinite}@keyframes v{to{stroke-dashoffset:-16}}' +
  '.beam{animation:b 8s linear infinite}@keyframes b{0%{transform:scaleX(1)}25%{transform:scaleX(.04)}50%{transform:scaleX(-1)}75%{transform:scaleX(-.04)}100%{transform:scaleX(1)}}' +
  '.k{animation:k 4s ease-in-out infinite alternate}@keyframes k{to{opacity:.2}}' +
  '.o{opacity:0;animation:o 3s ease-out infinite}@keyframes o{0%{opacity:.9;transform:scale(.1)}100%{opacity:0;transform:scale(1.3)}}' +
  '.bob{animation:bob 4s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(calc(var(--a)*-6px))}}' +
  '.up{animation:up 15s ease-in-out infinite alternate}@keyframes up{from{transform:translate(-6px,16px)}to{transform:translate(12px,-20px)}}' +
  '.sway{animation:sway 3s ease-in-out infinite alternate}@keyframes sway{from{transform:rotate(calc(var(--a)*-5deg))}to{transform:rotate(calc(var(--a)*5deg))}}' +
  '.nod{animation:nod 3s ease-in-out infinite}@keyframes nod{0%,55%,100%{transform:none}65%,85%{transform:rotate(5deg)}}' +
  '.hop{animation:hop 1s ease-in-out infinite}@keyframes hop{0%,40%,100%{transform:none}60%,75%{transform:translateY(calc(var(--a)*-13px))}}' +
  '.drift{animation:drift 6s ease-in-out infinite alternate}@keyframes drift{from{transform:translate(calc(var(--a)*-3px),calc(var(--a)*-1.7px))}to{transform:translate(calc(var(--a)*3px),calc(var(--a)*1.7px))}}' +
  '.c{animation:c 30s ease-in-out infinite alternate}@keyframes c{to{transform:translateX(56px)}}' +
  '.fly{animation:fly 46s linear infinite}@keyframes fly{0%{transform:translateX(-900px)}62%,100%{transform:translateX(980px)}}' +
  '.swim{animation:swim 38s ease-in-out infinite alternate}@keyframes swim{from{transform:translate(-14px,10px) rotate(-3deg)}to{transform:translate(44px,-16px) rotate(3deg)}}' +
  '.tail{animation:tail 2.4s ease-in-out infinite alternate}@keyframes tail{from{transform:rotate(-9deg)}to{transform:rotate(13deg)}}' +
  '.wing{animation:wing .6s ease-in-out infinite alternate}@keyframes wing{to{transform:scaleY(-.5)}}' +
  '.flock{animation:flock 34s linear infinite}@keyframes flock{from{transform:translate(-160px,60px)}to{transform:translate(1180px,-120px)}}' +
  '.fall{animation:fall 1.1s linear infinite}@keyframes fall{to{transform:translate(-60px,320px)}}' +
  '.snow{animation:snow 9s linear infinite}@keyframes snow{to{transform:translate(30px,320px)}}' +
  '.bang{opacity:0;animation:bang 3.6s ease-out infinite}@keyframes bang{0%{opacity:0;transform:scale(.05)}8%{opacity:1}45%{opacity:1;transform:scale(1)}70%,100%{opacity:0;transform:scale(1.12) translateY(12px)}}' +
  '.walk{animation:walk 24s linear infinite alternate}.step{animation:step .5s ease-in-out infinite alternate}@keyframes step{to{transform:translateY(-1.6px)}}' +
  'text{font:600 14.5px -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;stroke:none}.still{display:none}' +
  '@media(prefers-reduced-motion:reduce){*{animation:none!important}.still{display:inline}}'

/** The edge of the grass, for cutting off shadows. */
function outline() {
  /** @type {string[]} */
  const parts = []
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) {
    if (kind(col, row) === ' ') continue
    const z = heightAt(col, row)
    parts.push(`M${[[col, row], [col + 1, row], [col + 1, row + 1], [col, row + 1]].map(([x, y]) => project([x, y, z]).map(round).join(' ')).join('L')}Z`)
  }
  return parts.join('')
}

// ---------------------------------------------------------------- the train

/** Four wagons go round the loop. A wagon is painted once for every row it passes
 * through, and each copy shows only while the wagon is in that row, so that it
 * goes behind the houses in front of it and in front of the ones behind it.
 * @param {SvgBrush} b */
function railway(b) {
  const corners = TRACK
  const way = [...corners, corners[0]]
  const lengths = corners.map((p, i) => Math.hypot(way[i + 1][0] - p[0], way[i + 1][1] - p[1]))
  const total = lengths.reduce((a, c) => a + c, 0)
  const seconds = 30
  /** @type {number[]} */
  const starts = []
  lengths.reduce((a, c, i) => ((starts[i] = a), a + c), 0)
  const percent = (/** @type {number} */ d) => `${((d / total) * 100).toFixed(2)}%`
  const place = (/** @type {[number, number]} */ [x, y]) => { const [a, c] = project([x, y, 0]); return `translate(${round(a)}px,${round(c)}px)` }
  let css = `@keyframes go{${way.map((p, i) => `${i === corners.length ? '100%' : percent(starts[i])}{transform:${place(p)}}`).join('')}}.t{opacity:0;animation:go ${seconds}s linear infinite,on ${seconds}s step-end infinite}`

  /** Every stretch that needs its own copy: where in the painting order, and from when to when. @type {Map<string, { leg: number, from: number, to: number }[]>} */
  const copies = new Map()
  const add = (/** @type {number} */ col, /** @type {number} */ row, /** @type {number} */ leg, /** @type {number} */ from, /** @type {number} */ to) => copies.set(`${col},${row}`, [...(copies.get(`${col},${row}`) ?? []), { leg, from, to }])
  add(9, 3, 0, starts[0], starts[1])
  add(9, 3, 1, starts[1], starts[2])
  for (let row = 4; row < 9; row++) add(9, row, 2, starts[2] + row - 4, starts[2] + row - 3)
  add(9, 9, 3, starts[3], starts[4])
  add(9, 9, 4, starts[4], starts[5])
  add(3, 9, 5, starts[5], starts[6])
  for (let row = 4; row < 9; row++) add(3, row, 6, starts[6] + 8 - row, starts[6] + 9 - row)

  const cars = 4
  const gap = 0.52
  // One drawing per wagon and direction.
  const ids = Array.from({ length: cars }, (_, i) => corners.slice(0, 7).map((p, leg) => {
    const id = `t${i}${leg}`
    b.defs.push(`<g id="${id}">${b.capture(() => wagon(b, i, Math.atan2(way[leg + 1][1] - p[1], way[leg + 1][0] - p[0])))}</g>`)
    return id
  }))
  let n = 0
  /** @param {number} col @param {number} row */
  const paint = (col, row) => (copies.get(`${col},${row}`) ?? []).map(({ leg, from, to }) => {
    const name = `v${n++}`
    css += `@keyframes ${name}{${from > 0.001 ? '0%{opacity:0}' : ''}${percent(from)}{opacity:1}${percent(to)}{opacity:0}}`
    // The wagon that is behind is painted first when the train comes towards us.
    const order = leg <= 2 ? [3, 2, 1, 0] : [0, 1, 2, 3]
    return order.map((i) => `<use href="#${ids[i][leg]}" class="t" style="animation-name:go,${name};animation-delay:${round(i * gap * (seconds / total) * 10) / 10 - seconds}s"/>`).join('')
  }).join('') + (col === 9 && row === 9 ? parked() : '')
  /** For people who asked their computer for less motion. */
  const parked = () => ids.map((legs, i) => { const [x, y] = project([8.6 - i * gap, 9.5, 0]); return `<use class="still" href="#${legs[0]}" x="${round(x)}" y="${round(y)}"/>` }).reverse().join('')
  Object.defineProperty(paint, 'css', { get: () => css })
  return /** @type {typeof paint & { css: string }} */ (paint)
}

export const WALKERS = [
  { row: 10, y: 10.04, from: 1.3, to: 5.6, seconds: 34, shirt: '#4c97e8', skin: '#c98f68', hair: '#2c2230' },
  { row: 3, y: 2.98, from: 4.6, to: 10.2, seconds: 42, shirt: '#ef86a8', skin: '#8a5a3c', hair: '#1f1a26' },
  { row: 9, y: 8.98, from: 4.3, to: 5.8, seconds: 14, shirt: '#ffffff', skin: '#e8b48c', hair: '#7a4a2f' },
  { row: 10, y: 10.06, from: 7.3, to: 10.5, seconds: 26, shirt: '#f7b538', skin: '#b97b56', hair: '#2c2230' },
]
/** @param {SvgBrush} b @param {typeof WALKERS[number]} w */
function walker(b, w) {
  const [ax, ay] = project([w.from, w.y, 0])
  const [bx, by] = project([w.to, w.y, 0])
  b.out.push(`<g transform="translate(${round(ax)} ${round(ay)})"><g><animateTransform attributeName="transform" type="translate" values="0 0;${round(bx - ax)} ${round(by - ay)};0 0" dur="${w.seconds}s" repeatCount="indefinite"/><g class="step">${b.capture(() => person(b, w.shirt, w.skin, w.hair))}</g></g></g>`)
}

// ---------------------------------------------------------------- around the island

/** @type {[number, number, number]} */
export const ISLET = [15.05, 5.9, -1.6]
/** A rope bridge from the east side to the rock next door. @param {import('./brush.js').Brush} b */
export function bridge(b) {
  const [from, to] = [[12, 6.5, 0.02], [14.5, 6.25, -1.62]]
  const steps = 16
  const at = (/** @type {number} */ t, /** @type {number} */ side, /** @type {number} */ up) => /** @type {import('./mesh.js').Vec} */ ([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + side, from[2] + (to[2] - from[2]) * t - Math.sin(t * Math.PI) * 0.5 + up])
  for (let i = 0; i <= steps; i++) b.line(at(i / steps, -0.11, 0), at(i / steps, 0.11, 0), 0.055, i % 2 ? '#a9744f' : '#be8860')
  for (const side of [-0.12, 0.12]) for (let i = 0; i < steps; i++) {
    b.line(at(i / steps, side, 0.17), at((i + 1) / steps, side, 0.17), 0.014, '#fff1dc')
    if (i % 2 === 0) b.line(at(i / steps, side, 0), at(i / steps, side, 0.17), 0.01, '#fff1dc')
  }
}

/** The stream leaves the island below G12. @param {import('./mesh.js').Light} light */
function waterfall(light) {
  const [x0, x1, y] = [6.05, 6.95, 12.01]
  const deep = 3.7
  const p = (/** @type {number} */ x, /** @type {number} */ out, /** @type {number} */ z) => project([x, y + out, z]).map(round).join(' ')
  const lines = [0.12, 0.28, 0.42, 0.57, 0.72, 0.88].map((t, i) => {
    const x = x0 + (x1 - x0) * t
    return `<path class="v" style="animation-delay:-${round(i * 0.27)}s" d="M${p(x, 0, -0.12)}L${p(x, 0.06, -deep + 0.3 + i * 0.05)}" stroke="${tint('#ffffff', light, 0.95)}" stroke-width="2.2" stroke-linecap="round"/>`
  })
  const [mx, my] = project([(x0 + x1) / 2, y + 0.06, -deep])
  return `<path d="M${p(x0, 0, -0.1)}L${p(x1, 0, -0.1)}L${p(x1 - 0.1, 0.06, -deep)}L${p(x0 + 0.1, 0.06, -deep)}Z" fill="url(#fall)"/>${lines.join('')}` +
    [-22, -8, 8, 22].map((dx, i) => `<ellipse class="k" style="animation-delay:-${i}s" cx="${round(mx + dx)}" cy="${round(my + Math.abs(dx) / 4)}" rx="18" ry="10" fill="${tint('#ffffff', light, 0.9)}" opacity=".8"/>`).join('')
}

/** @param {number} col @param {number} row @param {number} z @param {string} text @param {import('./mesh.js').Light} light @param {boolean} [fresh] */
function sign(col, row, z, text, light, fresh = false) {
  const [px, py] = project([col + 1.03, row + 1.03, z])
  const w = text.length * 7.7 + 18
  const [paper, ink, edge] = fresh ? ['#ffd45e', '#3a2a3a', '#b9862a'] : light.night ? ['#2b3060', '#ffe9a0', '#6d77b8'] : ['#ffffff', '#2d3142', '#7a5238']
  return `<g transform="translate(${round(px)} ${round(py)})"><path d="M0 9V-2" stroke="${edge}" stroke-width="3"/><rect x="${round(-w / 2)}" y="-19" width="${round(w)}" height="22" rx="6" fill="${paper}" stroke="${edge}" stroke-width="1.3"/><text y="-3" text-anchor="middle" fill="${ink}">${escape(text)}</text></g>`
}

/** @param {string} sky */
function gradients(sky) {
  const [inner, outer] = { dawn: ['#ffd9c4', '#c9b6ea'], day: ['#d4f1ff', '#8fd0f8'], dusk: ['#ffc39a', '#e58fb4'], night: ['#39469c', '#1a2158'] }[sky] ?? ['#d4f1ff', '#8fd0f8']
  const fade = (/** @type {string} */ id, /** @type {string} */ colour, /** @type {number} */ strength) => `<radialGradient id="${id}"><stop stop-color="${colour}" stop-opacity="${strength}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`
  const ray = (/** @type {string} */ id, /** @type {string} */ way) => `<linearGradient id="${id}"${way}><stop stop-color="#ffe9a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>`
  return `<radialGradient id="sky"><stop stop-color="${inner}" stop-opacity=".95"/><stop offset=".5" stop-color="${outer}" stop-opacity=".62"/><stop offset=".72" stop-color="${outer}" stop-opacity=".3"/><stop offset=".88" stop-color="${outer}" stop-opacity=".07"/><stop offset="1" stop-color="${outer}" stop-opacity="0"/></radialGradient>` +
    fade('halo', '#ffd86b', 0.65) + fade('mint', '#8ff0e0', 0.6) + fade('lilac', '#c9a6ff', 0.6) + ray('beam', '') + ray('beam2', ' x1="1" x2="0"') +
    (sky === 'night' ? '<linearGradient id="aurora" x2="0" y2="1"><stop stop-color="#8f9bff" stop-opacity="0"/><stop offset=".55" stop-color="#7fb4f0" stop-opacity=".22"/><stop offset=".9" stop-color="#6ff0c0" stop-opacity=".4"/><stop offset="1" stop-color="#6ff0c0" stop-opacity="0"/></linearGradient>' : '') +
    `<linearGradient id="fall" x2="0" y2="1"><stop stop-color="${sky === 'night' ? '#4c74c8' : '#8fdcf6'}"/><stop offset="1" stop-color="${sky === 'night' ? '#4c74c8' : '#c9f0fb'}" stop-opacity=".25"/></linearGradient>`
}

/** @param {string} sky @param {import('./mesh.js').Light} light */
function heavens(sky, light) {
  const glow = `<ellipse cx="0" cy="236" rx="585" ry="500" fill="url(#sky)"/>`
  if (sky === 'night') {
    const stars = Array.from({ length: 70 }, (_, i) => `<circle class="k" style="animation-delay:-${round(noise(i, 3) * 5)}s" cx="${round(-505 + noise(i, 1) * 1010)}" cy="${round(-205 + noise(i, 2) ** 1.4 * 560)}" r="${round(0.7 + noise(i, 4) * 1.4)}" fill="${i % 4 ? '#e8e4ff' : '#ffe9a0'}"/>`)
    const aurora = Array.from({ length: 46 }, (_, i) => { const x = -470 + i * 21; const y = -66 - Math.sin(i / 6) * 40; const h = 60 + noise(i, 2) * 56; return `<rect x="${x}" y="${round(y - h)}" width="21" height="${round(h)}" fill="url(#aurora)" opacity="${((0.4 + noise(i, 3) * 0.6) * Math.sin(((i + 0.5) / 46) * Math.PI)).toFixed(2)}"/>` }).join('')
    return `${glow}<g class="k" style="animation-duration:9s">${aurora}</g>${stars.join('')}<path fill="#fbe7a1" d="M-404 -152a36 36 0 1 0 30 54a29 29 0 0 1 -30 -54z"/><path class="shoot" d="M250 -190l-70 44" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;0;.9;0;0" keyTimes="0;.92;.94;.97;1" dur="11s" repeatCount="indefinite"/></path>`
  }
  const [x, y, colour] = { dawn: [-420, 60, '#ffb27a'], dusk: [430, 20, '#ff8f63'] }[sky] ?? [-404, -112, '#ffd257']
  void light
  return `${glow}<circle class="k" cx="${x}" cy="${y}" r="62" fill="${colour}" opacity=".18"/><circle cx="${x}" cy="${y}" r="46" fill="${colour}" opacity=".3"/><circle cx="${x}" cy="${y}" r="34" fill="${colour}"/>`
}

/** @param {number} x @param {number} y @param {number} size @param {import('./mesh.js').Light} light @param {number} delay */
function cloud(x, y, size, light, delay) {
  const [high, main, low] = light.night ? ['#6b75ad', '#5b659c', '#464f85'] : [tint('#ffffff', light, 1), tint('#f7faff', light, 0.88), tint('#dfe7f5', light, 0.7)]
  return `<g transform="translate(${x} ${y}) scale(${size})"><g class="c" style="animation-delay:${delay}s"><path fill="${low}" d="M-52 16a18 18 0 0 1 2 -36a30 30 0 0 1 54 -12a24 24 0 0 1 40 14a17 17 0 0 1 4 34z"/><path fill="${main}" d="M-50 9a15 15 0 0 1 4 -29a29 29 0 0 1 52 -10a22 22 0 0 1 36 14a13 13 0 0 1 2 25z"/><path fill="${high}" d="M-34 -20a27 27 0 0 1 40 -13a20 20 0 0 1 28 6a26 26 0 0 0 -24 4a30 30 0 0 0 -44 3z" opacity=".8"/></g></g>`
}

/** Something large lives under the island. @param {import('./mesh.js').Light} light */
function whale(light) {
  const [skin, belly, dark] = light.night ? ['#3f5aa8', '#8fa3e0', '#2b3c7c'] : [tint('#5b8fd0', light, 0.8), tint('#e9f1fb', light, 0.85), tint('#3f6fae', light, 0.6)]
  return `<g transform="translate(-372 560)scale(1.05)"><g class="swim">` +
    `<g class="tail" style="transform-origin:-72px 2px"><path fill="${dark}" d="M-66 -4c-20 -4 -30 -10 -36 -24c-8 6 -20 6 -28 0c4 16 14 24 26 27c-10 5 -16 14 -16 26c10 -8 20 -9 28 -5c2 -10 12 -15 28 -14z"/></g>` +
    `<path fill="${skin}" d="M-84 0c22 -4 34 -34 82 -38c50 -4 88 18 92 42c-10 24 -52 34 -92 30c-40 -3 -58 -24 -82 -34z"/><path fill="${belly}" d="M90 4c-10 24 -52 34 -92 30c-20 -2 -34 -8 -46 -15c46 8 92 4 138 -15z"/>` +
    [8, 22, 36, 50].map((x) => `<path d="M${x} ${33 - x / 9}q3 -7 1 -13" stroke="${dark}" stroke-width="1.1" fill="none" opacity=".45"/>`).join('') +
    `<path fill="${dark}" d="M10 16c-4 16 -16 26 -32 30c-2 -14 4 -26 16 -33z"/><circle cx="62" cy="-2" r="3.4" fill="#1d2440"/><circle cx="63.2" cy="-3.2" r="1.1" fill="#fff"/><path d="M88 6q-14 4 -24 2" stroke="${dark}" stroke-width="1.4" fill="none"/>` +
    [0, 1, 2].map((i) => `<circle class="s" style="animation-delay:-${i * 1.4}s" cx="26" cy="-42" r="4" fill="${belly}"/>`).join('') + '</g></g>'
}

/** A plane that tells the news. @param {import('./mesh.js').Light} light @param {Picture['event']} event @param {string | null} newest */
function plane(light, event, newest) {
  const text = event ? `${EVENTS[/** @type {keyof typeof EVENTS} */ (event.kind)] ?? 'Hello'} by ${event.by}` : newest ? `Welcome, ${newest}!` : 'Build something here!'
  const w = text.length * 8 + 30
  const [body, trim, paper, ink] = light.night ? ['#a3aee0', '#f4715c', '#39427e', '#ffe9a0'] : ['#ffffff', '#f4715c', '#fff6e2', '#3a2a3a']
  return `<g transform="translate(0 -168)"><g class="fly"><g class="step" style="animation-duration:2.4s"><path d="M${-w - 60} -13l${w} -3v28l${-w} 3l12 -14z" fill="${paper}" stroke="${trim}" stroke-width="1.6"/><text x="${-w / 2 - 54}" y="4" text-anchor="middle" fill="${ink}">${escape(text)}</text><path d="M-60 -2L-20 2" stroke="#7a7f99" stroke-width="1.2"/>` +
    `<path fill="${body}" d="M-26 -2c14 -9 44 -10 60 -4c8 3 8 10 0 12c-22 5 -48 3 -60 -2z"/><path fill="${trim}" d="M-28 -16l12 0l8 11l-16 3zM2 4h20l-8 13h-20zM8 -8h14l-4 -9h-12z"/><path fill="#8fd6f2" d="M14 -8c6 -5 12 -4 15 2l-14 1z"/><ellipse class="wing" cx="40" cy="1" rx="2" ry="12" style="transform-origin:40px 1px;animation-duration:.12s" fill="#7a7f99"/></g></g></g>`
}

/** @param {import('./mesh.js').Light} light */
function birds(light) {
  if (light.night) return ''
  const colour = mix(light.shade, '#2c2f55', 0.6)
  const one = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ d) => `<path class="wing" style="transform-origin:${x}px ${y}px;animation-delay:-${d}s" d="M${x - 9} ${y - 4}q5 -3 9 4q4 -7 9 -4" fill="none" stroke="${colour}" stroke-width="2" stroke-linecap="round"/>`
  return `<g class="flock">${one(-500, 40, 0)}${one(-522, 54, 0.2)}${one(-526, 28, 0.4)}${one(-546, 66, 0.1)}${one(-552, 18, 0.3)}</g>`
}

function fireflies() {
  return Array.from({ length: 16 }, (_, i) => {
    const [x, y] = project([2 + noise(i, 7) * 9, 4 + noise(i, 8) * 7, 0.3 + noise(i, 9) * 0.6])
    return `<g class="drift" style="--a:${round(1.5 + noise(i, 6) * 2)};animation-duration:${round(4 + noise(i, 5) * 5)}s"><circle class="k" style="animation-duration:${round(1.4 + noise(i, 4) * 2)}s" cx="${round(x)}" cy="${round(y)}" r="1.9" fill="#f6ff9a"/></g>`
  }).join('')
}

const rainbow = () => `<g fill="none" stroke-width="13" opacity=".62">${['#ff7b6e', '#ffb35c', '#ffe066', '#7fd98a', '#6cb8ff', '#a58bf0'].map((c, i) => `<path stroke="${c}" d="M${-505 + i * 13} 330A${505 - i * 13} ${500 - i * 13} 0 0 1 ${505 - i * 13} 330"/>`).join('')}</g>`

/** @param {string | undefined} what @param {import('./mesh.js').Light} light */
function weather(what, light) {
  if (what === 'rain') {
    return Array.from({ length: 90 }, (_, i) => `<path class="fall" style="animation-delay:-${round(noise(i, 1) * 1.1 * 10) / 10}s" d="M${round(-420 + noise(i, 2) * 900)} ${round(-190 + noise(i, 3) * 440)}l-4 21" stroke="${light.night ? '#9fb4ff' : '#6da6e0'}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`).join('')
  }
  if (what === 'snow') {
    return Array.from({ length: 90 }, (_, i) => `<circle class="snow" style="animation-delay:-${round(noise(i, 1) * 9)}s;animation-duration:${round(6 + noise(i, 5) * 6)}s" cx="${round(-460 + noise(i, 2) * 900)}" cy="${round(-190 + noise(i, 3) * 440)}" r="${round(1.6 + noise(i, 4) * 2)}" fill="#ffffff" stroke="#9fb0d8" stroke-width=".4"/>`).join('')
  }
  if (what === 'fireworks') {
    return [[-250, -70, '#ff7b6e', 0], [180, -120, '#ffe066', 1.1], [-40, -150, '#7fe0ff', 2.1], [330, -30, '#c79bff', 0.6], [-360, 40, '#7ff0b0', 2.8], [90, -40, '#ff9ad0', 3.1]].map(([x, y, c, d]) => {
      const rays = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 58 : 82; return `M${round(Math.cos(a) * r * 0.45)} ${round(Math.sin(a) * r * 0.45)}L${round(Math.cos(a) * r)} ${round(Math.sin(a) * r)}` }).join('')
      const dots = Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return `<circle cx="${round(Math.cos(a) * 70)}" cy="${round(Math.sin(a) * 70)}" r="2.6"/>` }).join('')
      return `<g transform="translate(${x} ${y})"><g class="bang" style="animation-delay:-${d}s" fill="${c}"><path d="${rays}" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>${dots}</g></g>`
    }).join('')
  }
  return ''
}

/** @param {string} text */
export const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
