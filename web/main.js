import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { SvgBrush } from '../src/brush.js'
import { BUILDINGS } from '../src/buildings.js'
import { USERNAME } from '../src/issue.js'
import { readIsland } from '../src/island.js'
import { blob, noise, panel, ring } from '../src/mesh.js'
import { person } from '../src/parts.js'
import { EVENTS, GROW, ISLET, SKIES, WALKERS, bridge, skyAt } from '../src/render.js'
import { COLOURS, PLOTS, SIZE, TRACK, balloon, boat, cell, crossing, grass, heightAt, islet, kind, mountain, rails, rock, sides, station, wagon, water, wild } from '../src/world.js'
import { GlBrush, LIGHTEN } from './brush.js'

const $ = (id) => document.getElementById(id)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const asked = decodeURIComponent(location.search.slice(1).split('&')[0])
const owner = USERNAME.test(asked) ? asked : 'waji200'

// ---------------------------------------------------------------- the stage

const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(24, 1, 5, 220)
const sun = new THREE.DirectionalLight('#fff', 2)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.02
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 })
const sky = new THREE.HemisphereLight('#fff', '#888', 1)
scene.add(sun, sun.target, sky)
const MIDDLE = new THREE.Vector3(SIZE / 2, 0, SIZE / 2)
sun.target.position.copy(MIDDLE)

const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.enablePan = false
// The backs of the houses are bare, so you can walk around the front half.
Object.assign(controls, { minAzimuthAngle: Math.PI / 4 - 0.72, maxAzimuthAngle: Math.PI / 4 + 0.72, minPolarAngle: 0.5, maxPolarAngle: 1.5, minDistance: 12, maxDistance: 80 })
const lookAt = new THREE.Vector3(6, -0.4, 6)
const wide = { target: lookAt.clone(), distance: 44 }
controls.target.copy(lookAt)

function resize() {
  const { innerWidth: w, innerHeight: h } = window
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  // The island is about 21 wide and 17 high.
  const fit = Math.max(19 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect), 14.6 / (2 * Math.tan((camera.fov * Math.PI) / 360)))
  wide.distance = Math.min(78, fit)
}
addEventListener('resize', resize)
resize()

const direction = (azimuth, polar) => new THREE.Vector3(Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth))
camera.position.copy(lookAt).addScaledVector(direction(Math.PI / 4 - (calm ? 0 : 0.6), calm ? 0.98 : 1.25), wide.distance * (calm ? 1 : 1.35))

/** Where the camera is going, if it is going somewhere. */
let flight = null
function flyTo(target, distance, azimuth = null, polar = null) {
  const now = camera.position.clone().sub(controls.target)
  const s = new THREE.Spherical().setFromVector3(now)
  flight = { t: 0, from: controls.target.clone(), to: target.clone(), d0: s.radius, d1: distance, a0: s.theta, a1: azimuth ?? s.theta, p0: s.phi, p1: polar ?? s.phi }
  if (calm) flight.t = 1
}
canvas.addEventListener('pointerdown', () => { flight = null })
canvas.addEventListener('wheel', () => { flight = null }, { passive: true })

// ---------------------------------------------------------------- the island

let island = readIsland(null)
let hour = 'day'
let moving = []
let world = null
/** One group for every plot, so that one can change without the others. */
const plots = new Map()

function paint() {
  const light = SKIES[hour]
  if (world) scene.remove(world)
  for (const { group } of plots.values()) scene.remove(group)
  moving = []
  plots.clear()
  const b = new GlBrush(light)
  for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) {
    water(b, col, row); sides(b, col, row); grass(b, col, row); crossing(b, col, row)
    if (kind(col, row) === '=') rails(b, col, row)
  }
  rock(b, true)
  mountain(b)
  station(b)
  boat(b)
  bridge(b)
  waterfall(b)
  b.move('bob', { at: ISLET, seconds: 6, amount: 2 }, () => b.at(...ISLET, 1, () => islet(b)))
  for (const w of WALKERS) walk(b, w)
  train(b)
  for (const [x, y, z, s, a, c] of [[3.2, 14, 3.9, 1.3, '#f4715c', '#fff1dc'], [14.2, 2, 3.6, 1.1, '#2fb0a5', '#ffd45e']]) b.move('bob', { at: [x, y, z], seconds: 9 + s, amount: 9 }, () => b.at(x, y, z, s, () => balloon(b, a, c)))
  clouds(b)
  whale(b)
  world = b.done()
  moving.push(...b.moving)
  scene.add(world)
  for (const p of PLOTS) plot(p)

  const [sx, sy, sz] = light.sun
  sun.position.copy(MIDDLE).add(new THREE.Vector3(sx, sz, sy).normalize().multiplyScalar(25))
  sun.color.set(light.light)
  sun.intensity = light.night ? 3.4 : 2.5
  sky.color.set(light.shade).lerp(new THREE.Color('#fff'), light.night ? 0 : 0.35)
  sky.groundColor.set(light.shade)
  sky.intensity = light.night ? 5.2 : 2
  stars.visible = light.night
  document.body.dataset.sky = hour
  settled = false
}

/** What stands on a plot: somebody's building, the one you're trying out, or nature. @param {string} name */
function plot(name) {
  const old = plots.get(name)
  if (old) { scene.remove(old.group); moving = moving.filter((m) => !old.moving.includes(m)) }
  const { col, row } = cell(name)
  const own = [...island.landmarks, ...island.neighbours].find((p) => p.plot === name)
  const b = new GlBrush(SKIES[hour])
  const what = trying?.plot === name ? trying : own
  b.at(col + 0.5, row + 0.5, heightAt(col, row), what ? GROW : 1, () => {
    if (what) BUILDINGS[what.building].paint(b, COLOURS[what.colour], noise(col, row))
    else wild(b, col, row)
  })
  if (trying?.plot === name) b.flat('z', heightAt(col, row) + 0.012, [{ points: [[col + 0.03, row + 0.03], [col + 0.97, row + 0.03], [col + 0.97, row + 0.97], [col + 0.03, row + 0.97]], colour: '#ffe9a0', glow: true }])
  const group = b.done()
  plots.set(name, { group, moving: b.moving, own })
  moving.push(...b.moving)
  scene.add(group)
  return group
}

// ---------------------------------------------------------------- what moves

function train(b) {
  const way = [...TRACK, TRACK[0]]
  const lengths = TRACK.map((p, i) => Math.hypot(way[i + 1][0] - p[0], way[i + 1][1] - p[1]))
  const total = lengths.reduce((a, c) => a + c, 0)
  const turnAt = (i) => Math.atan2(way[i + 1][1] - way[i][1], way[i + 1][0] - way[i][0])
  for (const i of [0, 1, 2, 3]) {
    const car = b.apart([0, 0, 0], () => wagon(b, i, 0))
    b.moving.push((t) => {
      let d = (((t / 30) * total - i * 0.52) % total + total) % total
      let leg = 0
      while (d > lengths[leg]) d -= lengths[leg++]
      const k = d / lengths[leg]
      car.position.set(way[leg][0] + (way[leg + 1][0] - way[leg][0]) * k, 0, way[leg][1] + (way[leg + 1][1] - way[leg][1]) * k)
      // Lean into the next bend a little early, so that the wagons don't snap round.
      const next = turnAt((leg + 1) % TRACK.length)
      const before = turnAt((leg + TRACK.length - 1) % TRACK.length)
      const bend = (a, c) => Math.atan2(Math.sin(c - a), Math.cos(c - a))
      const here = turnAt(leg)
      const left = lengths[leg] - d
      car.rotation.y = -(here + (left < 0.25 ? bend(here, next) * (0.5 - left * 2) : d < 0.25 ? bend(here, before) * (0.5 - d * 2) : 0))
    })
  }
}

function walk(b, w) {
  const who = b.apart([w.from, w.y, 0], () => b.at(w.from, w.y, 0, 1, () => person(b, w.shirt, w.skin, w.hair)))
  b.moving.push((t) => {
    const p = 1 - Math.abs(((t / w.seconds) % 1) * 2 - 1)
    who.position.x = w.from + (w.to - w.from) * p
    who.position.y = Math.abs(Math.sin(t * 6)) * 0.03
  })
}

function waterfall(b) {
  const [x0, x1, y] = [6.05, 6.95, 12.01]
  b.glass([panel([[x0, y, -0.1], [x1, y, -0.1], [x1 - 0.1, y + 0.1, -4], [x0 + 0.1, y + 0.1, -4]], [0, 1, 0])], '#8fdcf6')
  for (let i = 0; i < 30; i++) {
    const [x, delay, s] = [x0 + 0.08 + noise(i, 1) * 0.74, noise(i, 2), 0.05 + noise(i, 3) * 0.05]
    const drop = b.sprite([x, y + 0.05, 0], DROP, '#ffffff', s)
    drop.scale.set(s * 0.6, s * 5, 1)
    b.moving.push((t) => { const p = (t * 0.55 + delay) % 1; drop.position.y = -0.1 - p * p * 3.9; drop.material.opacity = 0.9 * (1 - p * 0.7) })
  }
  for (let i = 0; i < 7; i++) {
    const s = b.sprite([x0 + noise(i, 4) * 0.9, y + 0.1, -3.9], DROP, '#ffffff', 0.8)
    b.moving.push((t) => { const p = (t / 3 + i / 7) % 1; s.scale.setScalar(0.3 + p * 0.9); s.material.opacity = 0.35 * (1 - p) })
  }
}
const DROP = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 })
  const g = c.getContext('2d')
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 32, 32)
  return new THREE.CanvasTexture(c)
})()

function clouds(b) {
  const tone = b.light.night ? '#5b659c' : '#ffffff'
  for (const [x, y, z, s] of [[-3, 9, -3.4, 1.4], [13, 13, -4.4, 1.5], [17, 1, -1.6, 1.2], [-6, -2, 3.2, 1.3], [6, -8, 6.4, 1.6], [16, -5, 5.4, 1.1]]) {
    const own = b.apart([x, y, z], () => b.at(x, y, z, s, () => [[0, 0, 0, 0.8], [0.8, -0.2, -0.1, 0.6], [-0.8, 0.2, -0.12, 0.55], [0.3, 0.4, 0.2, 0.55], [1.35, -0.3, -0.22, 0.36], [-1.3, 0.3, -0.24, 0.32]].forEach(([cx, cy, cz, r], i) => b.solid(blob(cx, cy, cz, r, 0.62, i), tone, { cast: false }))))
    const home = own.position.x
    b.moving.push((t) => { own.position.x = home + Math.sin(t * 0.06 + x) * 1.6 })
  }
}

/** It lives under the island and comes round now and then. */
function whale(b) {
  const [skin, belly, dark] = ['#4f86cc', '#eaf2fb', '#3a68a8']
  let tail
  const own = b.apart([0, 0, 0], () => {
    const body = [[-1.9, 0.12, 0.1], [-1.2, 0.36, 0.05], [-0.3, 0.68, 0], [0.7, 0.8, 0], [1.5, 0.66, 0], [2.05, 0.3, -0.04]]
    const round = (at, k) => ring(0, 0, 0, 1, 12).map(([a, c]) => [at[0], a * at[1] * k, at[2] + c * at[1] * 0.78 * k])
    for (let i = 0; i < body.length - 1; i++) {
      const [p, q] = [round(body[i], 1), round(body[i + 1], 1)]
      p.forEach((_, j) => { const n = (j + 1) % 12; const low = p[j][2] + p[n][2] < body[i][2] * 2 - 0.5; b.solid([panel([p[j], p[n], q[n], q[j]], [0, p[j][1] + p[n][1], p[j][2] + p[n][2] - body[i][2] * 2])], low ? belly : skin, { cast: false }) })
    }
    b.solid([panel(round(body[5], 1), [1, 0, 0])], skin, { cast: false })
    for (const s of [-1, 1]) {
      b.solid([panel([[0.7, s * 0.7, -0.25], [1.1, s * 0.7, -0.2], [0.35, s * 1.6, -0.5]])], dark, { cast: false })
      b.solid(blob(1.62, s * 0.52, 0.12, 0.07), '#1d2440', { cast: false })
    }
    tail = b.apart([-1.85, 0, 0.1], () => { for (const s of [-1, 1]) b.solid([panel([[-1.8, 0, 0.1], [-2.2, s * 0.15, 0.12], [-2.75, s * 0.85, 0.2], [-2.35, s * 0.8, 0.16]])], dark, { cast: false }) })
  })
  own.scale.setScalar(1.15)
  b.moving.push((t) => {
    const a = 2.4 - t * 0.055
    own.position.set(6 + Math.cos(a) * 10, -3.4 + Math.sin(t * 0.3) * 0.5, 6 + Math.sin(a) * 10)
    own.rotation.set(0, Math.PI / 2 - a, Math.cos(t * 0.3) * 0.08)
    tail.rotation.z = Math.sin(t * 1.4) * 0.35
  })
}

const stars = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => { const [a, h] = [noise(i, 1) * 6.283, noise(i, 2)]; return [6 + Math.cos(a) * 100, -125 + h * 190, 6 + Math.sin(a) * 100] }).flat(), 3))
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe4ff', size: 2.2, sizeAttenuation: false, map: DROP, transparent: true, depthWrite: false }))
  p.visible = false
  scene.add(p)
  return p
})()

// ---------------------------------------------------------------- weather and other surprises

let party = null
function celebrate(what) {
  if (party) { scene.remove(party.group); party = null }
  if (!what) return
  const group = new THREE.Group()
  const ticks = []
  if (what === 'rain' || what === 'snow') {
    const n = what === 'rain' ? 700 : 900
    const at = Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * 11 : Math.random() * 16 - 2))
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3))
    group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: what === 'rain' ? '#8fc4f2' : '#ffffff', size: what === 'rain' ? 0.09 : 0.14, map: DROP, transparent: true, depthWrite: false })))
    ticks.push((t, dt) => {
      for (let i = 0; i < n; i++) {
        at[i * 3 + 1] -= dt * (what === 'rain' ? 13 : 1.2 + (i % 5) * 0.2)
        if (what === 'snow') at[i * 3] += Math.sin(t + i) * dt * 0.4
        if (at[i * 3 + 1] < 0) at[i * 3 + 1] += 11
      }
      g.attributes.position.needsUpdate = true
    })
  } else if (what === 'fireworks') {
    const tones = ['#ff7b6e', '#ffe066', '#7fe0ff', '#c79bff', '#7ff0b0', '#ff9ad0']
    for (let k = 0; k < 7; k++) {
      const n = 90
      const way = Array.from({ length: n }, () => new THREE.Vector3().randomDirection().multiplyScalar(1.6 + Math.random() * 0.9))
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
      const points = new THREE.Points(g, new THREE.PointsMaterial({ color: tones[k % 6], size: 0.22, map: DROP, transparent: true, depthWrite: false, ...(hour === 'night' ? LIGHTEN : {}) }))
      group.add(points)
      let round = -1
      ticks.push((t) => {
        const p = t / 2.6 + k / 7
        if (Math.floor(p) !== round) { round = Math.floor(p); points.position.set(Math.random() * 13 - 1, 5 + Math.random() * 3.5, Math.random() * 13 - 1) }
        const q = p % 1
        const r = 1 - (1 - q) ** 3
        way.forEach((v, i) => g.attributes.position.setXYZ(i, v.x * r, v.y * r - q * q * 1.1, v.z * r))
        g.attributes.position.needsUpdate = true
        points.material.opacity = q < 0.6 ? 1 : (1 - q) * 2.5
      })
    }
  } else if (what === 'rainbow') {
    ;['#ff7b6e', '#ffb35c', '#ffe066', '#7fd98a', '#6cb8ff', '#a58bf0'].forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(9.4 - i * 0.27, 0.135, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.72, depthWrite: false }))
      m.position.set(3.2, -1.4, 3.2)
      m.rotation.y = Math.PI / 4
      group.add(m)
    })
  } else if (what === 'balloons') {
    const b = new GlBrush(SKIES[hour])
    const pairs = [['#8472e0', '#ffd45e'], ['#ef86a8', '#ffffff'], ['#4c97e8', '#ffffff'], ['#f7b538', '#f4715c'], ['#2fb0a5', '#ffffff'], ['#f4715c', '#ffd45e'], ['#ffffff', '#ef86a8']]
    pairs.forEach(([a, c], i) => { const at = [1 + noise(i, 1) * 11, 1 + noise(i, 2) * 11, 3.4 + noise(i, 3) * 3]; b.move('bob', { at, seconds: 6 + i, delay: i, amount: 14 }, () => b.at(...at, 0.8 + noise(i, 4) * 0.5, () => balloon(b, a, c))) })
    group.add(b.done())
    ticks.push((t) => b.moving.forEach((m) => m(t)))
  }
  scene.add(group)
  party = { group, ticks }
}

// ---------------------------------------------------------------- pointing at things

const boxes = new THREE.Group()
for (const name of PLOTS) {
  const { col, row } = cell(name)
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }))
  m.position.set(col + 0.5, heightAt(col, row), row + 0.5)
  m.name = name
  boxes.add(m)
}
boxes.visible = true
scene.add(boxes)
const ray = new THREE.Raycaster()
const frame = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.7, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, depthTest: false }))
frame.visible = false
scene.add(frame)

function under(event) {
  const r = canvas.getBoundingClientRect()
  ray.setFromCamera(new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1), camera)
  for (const m of boxes.children) { const h = plots.get(m.name)?.own ? 1.1 : 0.06; m.scale.y = h * 1; m.position.y = heightAt(cell(m.name).col, cell(m.name).row) + h / 2 }
  boxes.updateMatrixWorld()
  return ray.intersectObjects(boxes.children)[0]?.object.name ?? null
}

let over = null
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons) return
  over = under(e)
  canvas.classList.toggle('over', Boolean(over))
  const own = over && plots.get(over).own
  $('tip').hidden = !over
  frame.visible = Boolean(over)
  if (!over) return
  const { col, row } = cell(over)
  frame.position.set(col + 0.5, heightAt(col, row) + 0.03, row + 0.5)
  $('tip').textContent = own ? own.name : 'Free. Click to build here'
  $('tip').style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 220)}px, ${e.clientY + 16}px)`
})
canvas.addEventListener('pointerleave', () => { $('tip').hidden = true; frame.visible = false })
let down = null
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY] })
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return
  const name = under(e)
  if (!name) return leave()
  const own = plots.get(name).own
  own ? visit(own) : build(name)
})

const centre = (name, up = 0.3) => { const { col, row } = cell(name); return new THREE.Vector3(col + 0.5, heightAt(col, row) + up, row + 0.5) }

function visit(own) {
  stopBuilding()
  const card = $('visit')
  const label = BUILDINGS[own.building].label.toLowerCase()
  const h = document.createElement('h2')
  h.textContent = own.name
  const p = document.createElement('p')
  p.textContent = own.url ? `This ${label} belongs to one of ${owner}'s projects.` : own.since ? `Built this ${label} on ${new Date(own.since).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.` : `A ${label}.`
  card.replaceChildren(h, p)
  const url = own.url ?? (own.since && USERNAME.test(own.name) ? `https://github.com/${own.name}` : null)
  if (url && /^https:\/\//.test(url)) card.append(Object.assign(document.createElement('a'), { href: url, className: 'main', textContent: own.url ? 'Open the project' : 'Say hello on GitHub' }))
  card.hidden = false
  flyTo(centre(own.plot), 15)
}
function leave() {
  $('visit').hidden = true
  stopBuilding()
  flyTo(wide.target, wide.distance)
}

// ---------------------------------------------------------------- building

let trying = null
let choice = { building: 'house', colour: 'coral' }
function build(name) {
  $('visit').hidden = true
  const before = trying?.plot
  trying = { plot: name, ...choice }
  if (before && before !== name) plot(before)
  appear(plot(name))
  $('builder').hidden = false
  document.body.classList.add('building')
  // On a phone the form covers the lower half, so look a bit below the plot.
  flyTo(centre(name, innerWidth < 720 ? -1.4 : 0.3), innerWidth < 720 ? 20 : 17)
}
function stopBuilding() {
  $('builder').hidden = true
  document.body.classList.remove('building')
  if (!trying) return
  const { plot: name } = trying
  trying = null
  plot(name)
}
/** New things pop up out of the ground. */
function appear(group) {
  if (calm) return
  const { x, y, z } = centre(trying.plot, 0)
  const start = clock
  const tick = () => {
    const p = Math.min(1, (clock - start) / 0.45)
    const k = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2
    group.scale.setScalar(Math.max(0.01, k))
    group.position.set(x * (1 - k), y * (1 - k), z * (1 - k))
    if (p === 1) moving = moving.filter((m) => m !== tick)
  }
  moving.push(tick)
}
function thumbnails() {
  $('buildings').querySelectorAll('label').forEach((l) => {
    const b = new SvgBrush(SKIES.day)
    BUILDINGS[l.dataset.id].paint(b, COLOURS[choice.colour], 0.3)
    l.querySelector('svg').innerHTML = `<style>.${l.dataset.id} .f,.${l.dataset.id} .s{display:none}${b.css().replace(/\.c/g, `.${l.dataset.id} .c`)}</style><g class="${l.dataset.id}" stroke-width=".7" stroke-linejoin="round">${b.out.join('')}</g>`
  })
}
function choose(change) {
  Object.assign(choice, change)
  if (change.colour) thumbnails()
  if (trying) { Object.assign(trying, change); appear(plot(trying.plot)) }
}
$('buildings').append(...Object.entries(BUILDINGS).map(([id, { label }], i) => {
  const l = document.createElement('label')
  l.dataset.id = id
  l.innerHTML = `<input type="radio" name="building" value="${id}"${i ? '' : ' checked'}><svg viewBox="-46 -80 92 106" aria-hidden="true"></svg>${label}`
  return l
}))
$('colours').append(...Object.entries(COLOURS).map(([id, c], i) => {
  const l = document.createElement('label')
  l.style.setProperty('--c', c)
  l.title = id
  l.innerHTML = `<input type="radio" name="colour" value="${id}" aria-label="${id}"${i ? '' : ' checked'}>`
  return l
}))
$('builder').addEventListener('change', (e) => choose({ [e.target.name]: e.target.value }))
$('builder').addEventListener('submit', (e) => {
  e.preventDefault()
  const capital = choice.colour[0].toUpperCase() + choice.colour.slice(1)
  open(issue('island: build', `### Building\n\n${BUILDINGS[choice.building].label}\n\n### Colour\n\n${capital}\n\n### Plot\n\n${trying.plot}`), '_blank', 'noopener')
})
const issue = (title, body) => `https://github.com/${owner}/${owner}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
$('close').onclick = leave
$('start').onclick = () => {
  const free = PLOTS.filter((p) => !plots.get(p).own)
  const near = free.filter((p) => { const { col, row } = cell(p); return col + row > 9 })
  build((near.length ? near : free)[Math.floor(Math.random() * (near.length || free.length))])
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') leave() })

$('events').append(...Object.entries(EVENTS).map(([id, label]) => {
  const a = Object.assign(document.createElement('a'), { href: issue(`island: ${id}`, 'Press the green button and look at the island in a minute.'), target: '_blank', rel: 'noopener', textContent: label })
  a.onpointerenter = a.onfocus = () => celebrate(id)
  return a
}))
$('send').addEventListener('toggle', () => { if (!$('send').open) celebrate(island.event?.kind) })

$('times').append(...Object.keys(SKIES).map((id) => {
  const b = Object.assign(document.createElement('button'), { textContent: id[0].toUpperCase() + id.slice(1) })
  b.onclick = () => setTime(id)
  b.dataset.id = id
  return b
}))
function setTime(id) {
  hour = id
  for (const b of $('times').children) b.setAttribute('aria-pressed', String(b.dataset.id === id))
  paint()
}

// ---------------------------------------------------------------- start

let clock = 7
let settled = false
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (!calm || !settled) {
    settled = true
    clock += dt || 0.001
    for (const m of [...moving]) m(clock)
    party?.ticks.forEach((m) => m(clock, dt))
  }
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 1.5)
    const k = flight.t < 0.5 ? 4 * flight.t ** 3 : 1 - (-2 * flight.t + 2) ** 3 / 2
    const mixed = (a, b) => a + (b - a) * k
    controls.target.lerpVectors(flight.from, flight.to, k)
    camera.position.copy(controls.target).addScaledVector(direction(mixed(flight.a0, flight.a1), mixed(flight.p0, flight.p1)), mixed(flight.d0, flight.d1))
    if (flight.t === 1) flight = null
  }
  controls.update()
  renderer.render(scene, camera)
})

const about = $('about')
$('title').textContent = `${owner}'s island`
document.title = `${owner}'s island`
thumbnails()
const file = new URLSearchParams(location.search).get('file')
const source = file && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? file : `https://raw.githubusercontent.com/${owner}/${owner}/HEAD/island/island.json`
try {
  const reply = await fetch(source)
  if (!reply.ok) throw new Error(String(reply.status))
  island = readIsland(await reply.json())
  const n = island.total
  const projects = island.landmarks.filter((l) => l.url).length
  about.textContent = `${projects ? `${projects} projects live here` : 'Ready to be settled'}${n ? `, and ${n} ${n === 1 ? 'visitor has' : 'visitors have'} moved in.` : '. No neighbours yet, so you would be the first.'}`
} catch {
  about.textContent = `${owner} has no island yet. This is what an empty one looks like. `
  about.append(Object.assign(document.createElement('a'), { href: 'https://github.com/waji200/readme-island', textContent: 'Get one' }))
  $('start').hidden = $('send').hidden = true
}
const local = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: island.timezone }).format(new Date()))
setTime(skyAt(local))
if (island.event && Date.parse(island.event.until) > Date.now()) celebrate(island.event.kind)
flyTo(wide.target, wide.distance, Math.PI / 4, 0.98)
// For the tests.
Object.assign(window, { islandPage: { info: renderer.info, plots, build, visit, setTime, celebrate, choose } })
