// The same brush as src/brush.js, but it makes WebGL shapes. On the island x and
// y lie flat and z goes up. Here y goes up, so the last two change places.
import * as THREE from 'three'
import { SCALE, loft, mix, panel, ring } from '../src/mesh.js'
import { onWall } from '../src/brush.js'

/** @typedef {import('../src/mesh.js').Vec} Vec */

const solidMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
const glassMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false })
const colour = new THREE.Color()
/** Adds light without making the see-through page behind the canvas darker. */
export const LIGHTEN = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }

/** @param {(c: CanvasRenderingContext2D) => void} draw */
function texture(draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  draw(/** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')))
  return new THREE.CanvasTexture(canvas)
}
const puff = texture((c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill() })
const circle = texture((c) => { c.strokeStyle = '#ff8f86'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 29, 0, 7); c.stroke() })
const soft = texture((c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
export const HALOS = { halo: '#ffc94d', mint: '#6fe8d4', lilac: '#b48cff' }

class Bucket {
  constructor() { this.position = /** @type {number[]} */ ([]); this.normal = /** @type {number[]} */ ([]); this.color = /** @type {number[]} */ ([]) }
  /** @param {Vec[]} points @param {Vec} n @param {string} fill */
  add(points, n, fill) {
    colour.set(fill)
    // The side that faces along the normal has to be the front.
    const [a, b, c] = points
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]]
    const ahead = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0
    for (let i = 1; i < points.length - 1; i++) for (const p of ahead ? [points[0], points[i + 1], points[i]] : [points[0], points[i], points[i + 1]]) {
      this.position.push(p[0], p[2], p[1])
      this.normal.push(n[0], n[2], n[1])
      this.color.push(colour.r, colour.g, colour.b)
    }
  }
  /** @param {THREE.Material} material @param {boolean} shadow */
  mesh(material, shadow) {
    const g = new THREE.BufferGeometry()
    for (const k of /** @type {const} */ (['position', 'normal', 'color'])) g.setAttribute(k, new THREE.Float32BufferAttribute(this[k], 3))
    const m = new THREE.Mesh(g, material)
    m.castShadow = shadow
    m.receiveShadow = material === solidMaterial
    return m
  }
}

/** @implements {import('../src/brush.js').Brush} */
export class GlBrush {
  /** @param {import('../src/mesh.js').Light} light */
  constructor(light) {
    this.light = light
    this.root = new THREE.Group()
    /** @type {((t: number) => void)[]} */
    this.moving = []
    this.origin = /** @type {Vec} */ ([0, 0, 0])
    this.size = 1
    this.open(this.root)
  }
  /** @param {THREE.Group} group */
  open(group) {
    this.group = group
    this.buckets = { cast: new Bucket(), flat: new Bucket(), glow: new Bucket(), glass: new Bucket() }
  }
  close() {
    for (const [name, b] of Object.entries(this.buckets)) if (b.position.length) this.group.add(b.mesh(name === 'glow' ? glowMaterial : name === 'glass' ? glassMaterial : solidMaterial, name === 'cast'))
  }
  /** Everything painted so far, ready for the scene. */
  done() {
    this.close()
    return this.root
  }
  /** Paints into a group of its own, which can then move around its middle. @param {Vec} at @param {() => void} paint */
  apart(at, paint) {
    const [group, buckets, origin] = [this.group, this.buckets, this.origin]
    const w = this.world(at)
    const own = new THREE.Group()
    own.position.set(w[0], w[2], w[1])
    group.add(own)
    this.open(own)
    this.origin = [origin[0] - w[0], origin[1] - w[1], origin[2] - w[2]]
    paint()
    this.close()
    ;[this.group, this.buckets, this.origin] = [group, buckets, origin]
    return own
  }

  /** @param {Vec} p @returns {Vec} */
  world([x, y, z]) {
    return [this.origin[0] + x * this.size, this.origin[1] + y * this.size, this.origin[2] + z * this.size]
  }
  at(x, y, z, scale, paint) {
    const [origin, size] = [this.origin, this.size]
    this.origin = this.world([x, y, z])
    this.size *= scale
    paint()
    ;[this.origin, this.size] = [origin, size]
  }
  solid(faces, fill, { cast = true, glow = false } = {}) {
    const bucket = glow ? this.buckets.glow : cast ? this.buckets.cast : this.buckets.flat
    for (const f of faces) bucket.add(f.points.map((p) => this.world(p)), f.normal, fill)
  }
  glass(faces, fill) {
    for (const f of faces) this.buckets.glass.add(f.points.map((p) => this.world(p)), f.normal, fill)
  }
  flat(side, out, shapes) {
    const n = /** @type {Vec} */ (side === 'x' ? [1, 0, 0] : side === 'y' ? [0, 1, 0] : [0, 0, 1])
    shapes.forEach((s, i) => (s.glow ? this.buckets.glow : this.buckets.flat).add(s.points.map(([a, b]) => this.world(onWall(side, out + 0.0012 * i, a, b))), n, s.colour))
  }
  line(from, to, width, fill) {
    const [a, b] = [from, to].map((p) => this.world(p))
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const n = Math.hypot(...d) || 1
    const u = Math.abs(d[2] / n) > 0.9 ? [1, 0, 0] : [0, 0, 1]
    const side = unit([d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]])
    const up = unit([d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]])
    const r = (width * this.size) / 2
    const around = (/** @type {number[]} */ p, /** @type {number} */ i) => { const t = (i / 5) * Math.PI * 2; return /** @type {Vec} */ (p.map((v, k) => v + (side[k] * Math.cos(t) + up[k] * Math.sin(t)) * r)) }
    for (let i = 0; i < 5; i++) {
      const t = ((i + 0.5) / 5) * Math.PI * 2
      this.buckets[width > 0.03 ? 'cast' : 'flat'].add([around(a, i), around(b, i), around(b, i + 1), around(a, i + 1)], /** @type {Vec} */ (side.map((v, k) => v * Math.cos(t) + up[k] * Math.sin(t))), fill)
    }
  }
  spin(at, side, seconds, shapes, { ticks } = {}) {
    const own = this.apart(at, () => this.at(...at, 1, () => this.flat(side, 0, shapes.map((s) => ({ ...s, points: s.points })))))
    const axis = side === 'x' ? 'x' : 'z'
    this.moving.push((t) => { own.rotation[axis] = ((ticks ? Math.floor((t / seconds) * ticks) / ticks : t / seconds) * Math.PI * 2) * (side === 'x' ? -1 : 1) })
  }
  move(motion, { at, seconds = 4, delay = 0, amount = 1 }, paint) {
    const own = this.apart(at, paint)
    const home = own.position.clone()
    const wave = (/** @type {number} */ t) => Math.sin(((t + delay) / seconds) * Math.PI)
    const px = 1 / SCALE
    this.moving.push({
      bob: (/** @type {number} */ t) => { own.position.y = home.y + (wave(t) + 1) * 3 * px * amount },
      sway: (/** @type {number} */ t) => { own.rotation.z = wave(t) * 0.09 * amount; own.rotation.x = wave(t) * 0.05 * amount },
      nod: (/** @type {number} */ t) => { own.rotation.z = -0.12 * Math.max(0, wave(t * 0.7)) ** 3 },
      hop: (/** @type {number} */ t) => { const p = ((t + delay) / seconds) % 1; own.position.y = home.y + (p > 0.4 ? Math.sin(((p - 0.4) / 0.6) * Math.PI) : 0) * 13 * px * amount },
      drift: (/** @type {number} */ t) => { own.position.x = home.x + wave(t) * 3 * px * amount },
    }[motion])
  }
  /** @param {Vec} at @param {THREE.Texture} map @param {string} fill @param {number} size @param {boolean} [light] */
  sprite(at, map, fill, size, light = false) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: fill, transparent: true, depthWrite: false, ...(light ? LIGHTEN : {}) }))
    const [x, y, z] = this.world(at)
    s.position.set(x, z, y)
    s.scale.setScalar(size * this.size)
    this.group.add(s)
    return s
  }
  smoke(at, size = 1) {
    for (const i of [0, 1, 2]) {
      const s = this.sprite(at, puff, this.light.night ? '#8b93b8' : '#ffffff', 0.13 * size)
      const [home, big] = [s.position.clone(), s.scale.x]
      this.moving.push((t) => {
        const p = (t / 4.2 + i / 3) % 1
        s.position.set(home.x + p * 0.18, home.y + p * 0.6, home.z)
        s.scale.setScalar(big * (0.7 + p * 0.8))
        s.material.opacity = p < 0.15 ? p * 5 : 0.75 * (1 - p)
      })
    }
  }
  halo(at, size = 1, tone = 'halo') {
    if (this.light.night) this.sprite(at, soft, HALOS[/** @type {keyof typeof HALOS} */ (tone)], 1.05 * size, true).material.opacity = 0.34
  }
  flame(at, size = 1) {
    const k = Math.abs(size)
    const own = this.apart(at, () => this.at(...at, k, () => {
      const up = Math.sign(size)
      const base = ring(0, 0, 0, 0.07, 7)
      this.solid(loft(base, [[0, 0, 0.24 * up]]), '#ff8f3c', { glow: true })
      this.solid(loft(ring(0, 0, 0.001, 0.04, 6), [[0, 0, 0.14 * up]]), '#ffe28a', { glow: true })
    }))
    this.moving.push((t) => { own.scale.y = 1 + Math.sin(t * 11) * 0.2 + Math.sin(t * 17) * 0.12 })
  }
  beam(at) {
    if (!this.light.night) return
    const own = this.apart(at, () => {})
    const g = new THREE.ConeGeometry(0.75, 5, 20, 1, true).translate(0, -2.5, 0).rotateZ(Math.PI / 2)
    const fade = g.attributes.position
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: fade.count }, (_, i) => { const k = Math.max(0, 1 - Math.abs(fade.getX(i)) / 5) * 0.026; return [k, k * 0.9, k * 0.6] }).flat(), 3))
    for (const turn of [0, Math.PI]) own.add(new THREE.Mesh(g.clone().rotateY(turn), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, ...LIGHTEN })))
    this.moving.push((t) => { own.rotation.y = (t / 8) * Math.PI * 2 })
  }
  jet(from, to, i) {
    const point = (/** @type {number} */ t) => /** @type {Vec} */ ([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + Math.sin(t * Math.PI) * 0.12])
    for (let k = 0; k < 6; k++) this.line(point(k / 6), point((k + 1) / 6), 0.025, k % 2 ? '#dff6ff' : '#a9e4f7')
    const drop = this.sprite(from, puff, '#ffffff', 0.06)
    const o = [this.origin, this.size]
    this.moving.push((t) => {
      const p = point((t * 1.3 + i * 0.17) % 1)
      const w = [o[0][0] + p[0] * o[1], o[0][1] + p[1] * o[1], o[0][2] + p[2] * o[1]]
      drop.position.set(w[0], w[2], w[1])
    })
  }
  waves(at) {
    for (const i of [0, 1, 2]) {
      const s = this.sprite(at, circle, '#ffffff', 0.1)
      this.moving.push((t) => { const p = (t / 3 + i / 3) % 1; s.scale.setScalar(0.1 + p * 1.1); s.material.opacity = 0.9 * (1 - p) })
    }
  }
  ripple([x, y, z], n) {
    this.move('drift', { at: [x, y, z], seconds: 4, delay: n * 4, amount: 1.6 }, () => {
      const [cx, cy] = [x - 0.2 + n * 0.4, y + 0.2 - n * 0.4]
      for (const [dx, w] of [[-0.13, 0.12], [0.06, 0.18]]) this.solid([panel([[cx + dx, cy, z + 0.006], [cx + dx + w, cy, z + 0.006], [cx + dx + w - 0.02, cy + 0.025, z + 0.006], [cx + dx + 0.02, cy + 0.025, z + 0.006]])], mix('#ffffff', '#4fbbe2', 0.2), { cast: false })
    })
  }
  shade() {}
  bunch(paint) { paint() }
  stamp(_key, paint) { paint() }
}

/** @param {number[]} v @returns {number[]} */
const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((c) => c / n) }
