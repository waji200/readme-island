// The state of an island and the rules for building on it.
import { BUILDINGS } from './buildings.js'
import { COLOURS, PLOTS, position } from './render.js'

/**
 * @typedef {{ plot: string, building: string, colour: string, name: string, url?: string }} Landmark
 * @typedef {{ plot: string, building: string, colour: string, name: string, since: string }} Neighbour
 * @typedef {{ timezone: string, landmarks: Landmark[], neighbours: Neighbour[], total: number }} Island
 * @typedef {{ building: string, colour: string, area: string }} Wish
 */

export const AREAS = /** @type {const} */ ({ any: 'Anywhere', water: 'By the water', edge: 'On the edge, for the view', middle: 'In the middle', together: 'Next to someone' })

/** @param {any} data @returns {Island} */
export function readIsland(data) {
  const known = (/** @type {any} */ p) => PLOTS.includes(p?.plot) && p.building in BUILDINGS && p.colour in COLOURS && typeof p.name === 'string'
  const neighbours = (data?.neighbours ?? []).filter(known)
  return {
    timezone: data?.timezone ?? 'UTC',
    landmarks: (data?.landmarks ?? []).filter(known),
    neighbours,
    total: Math.max(data?.total ?? 0, neighbours.length),
  }
}

/** Everything that stands on the island, landmarks first. @param {Island} island */
export const allPlots = (island) => [...island.landmarks, ...island.neighbours]

/**
 * Builds for a visitor. Everyone has one building, so asking again replaces it.
 * On a full island the longest-standing neighbour makes room.
 * @param {Island} island @param {string} name @param {Wish} wish @param {{ seed: number, now: Date }} options
 */
export function build(island, name, wish, { seed, now }) {
  const same = (/** @type {Neighbour} */ n) => n.name.toLowerCase() === name.toLowerCase()
  const before = island.neighbours.find(same)
  let neighbours = island.neighbours.filter((n) => !same(n))

  const free = () => {
    const taken = new Set([...island.landmarks, ...neighbours].map((p) => p.plot))
    return PLOTS.filter((p) => !taken.has(p))
  }
  /** @type {Neighbour | undefined} */
  let left
  if (free().length === 0) {
    left = neighbours[0]
    neighbours = neighbours.slice(1)
  }
  const plots = free()
  if (plots.length === 0) throw new Error('Landmarks take up the whole island. Remove one in island.json.')
  const others = new Set([...island.landmarks, ...neighbours].map((p) => p.plot))
  const wanted = plots.filter((p) => inArea(p, wish.area, others))
  const choice = wanted.length ? wanted : plots
  const plot = choice[scramble(seed) % choice.length]

  neighbours.push({ plot, building: wish.building, colour: wish.colour, name, since: now.toISOString().slice(0, 10) })
  return {
    island: { ...island, neighbours, total: island.total + (before ? 0 : 1) },
    plot, moved: Boolean(before), left: left?.name ?? null, areaFull: wanted.length === 0 && wish.area !== 'any',
  }
}

/** @param {Island} island @param {string} name */
export function remove(island, name) {
  const neighbours = island.neighbours.filter((n) => n.name.toLowerCase() !== name.toLowerCase())
  return { island: { ...island, neighbours }, found: neighbours.length < island.neighbours.length }
}

/** @param {string} plot @param {string} area @param {Set<string>} taken */
function inArea(plot, area, taken) {
  const around = beside(plot)
  if (area === 'water') return around.some((p) => WATERSIDE.has(p))
  if (area === 'edge') return around.some((p) => !PLOTS.includes(p) && !WATERSIDE.has(p))
  if (area === 'middle') {
    const { x, y } = position(plot)
    return Math.hypot(x - 4, y - 4) < 2.4
  }
  if (area === 'together') return around.some((p) => taken.has(p))
  return true
}
const WATERSIDE = new Set(['D4', 'E4', 'E5', 'E6', 'E7', 'E8'])

/** @param {string} plot */
function beside(plot) {
  const col = plot.charCodeAt(0)
  const row = Number(plot.slice(1))
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([c, r]) => `${String.fromCharCode(col + c)}${row + r}`)
}

/** Spreads consecutive issue numbers over the island. @param {number} n */
const scramble = (n) => Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0
