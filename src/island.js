// The state of an island and the rules for building on it.
import { BUILDINGS } from './buildings.js'
import { AREAS, COLOURS, PLOTS } from './world.js'
import { EVENTS } from './render.js'

/**
 * @typedef {{ plot: string, building: string, colour: string, name: string, url?: string }} Landmark
 * @typedef {{ plot: string, building: string, colour: string, name: string, since: string }} Neighbour
 * @typedef {{ timezone: string, landmarks: Landmark[], neighbours: Neighbour[], total: number, event?: Happening | null }} Island
 * @typedef {{ kind: string, by: string, until: string }} Happening something that goes on for a few hours
 * @typedef {{ building: string, colour: string, area: string, plot?: string | null }} Wish
 */


/** @param {any} data @returns {Island} */
export function readIsland(data) {
  const known = (/** @type {any} */ p) => PLOTS.includes(p?.plot) && p.building in BUILDINGS && p.colour in COLOURS && typeof p.name === 'string'
  const neighbours = (data?.neighbours ?? []).filter(known)
  return {
    timezone: data?.timezone ?? 'UTC',
    landmarks: (data?.landmarks ?? []).filter(known),
    neighbours,
    total: Math.max(data?.total ?? 0, neighbours.length),
    event: data?.event?.kind in EVENTS && !Number.isNaN(Date.parse(data.event.until)) ? { kind: data.event.kind, by: String(data.event.by), until: data.event.until } : null,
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
  const wanted = wish.plot ? plots.filter((p) => p === wish.plot) : plots.filter((p) => AREAS[wish.area].fits(p, others))
  const choice = wanted.length ? wanted : plots
  const plot = choice[scramble(seed) % choice.length]

  neighbours.push({ plot, building: wish.building, colour: wish.colour, name, since: now.toISOString().slice(0, 10) })
  return {
    island: { ...island, neighbours, total: island.total + (before ? 0 : 1) },
    plot, moved: Boolean(before), left: left?.name ?? null, areaFull: wanted.length === 0 && (wish.area !== 'any' || Boolean(wish.plot)),
  }
}

/** @param {Island} island @param {string} name */
export function remove(island, name) {
  const neighbours = island.neighbours.filter((n) => n.name.toLowerCase() !== name.toLowerCase())
  return { island: { ...island, neighbours }, found: neighbours.length < island.neighbours.length }
}

const HOURS = 6
/** Fireworks, rain and so on. They end by themselves. @param {Island} island @param {string} kind @param {string} by @param {Date} now */
export const celebrate = (island, kind, by, now) => ({ ...island, event: { kind, by, until: new Date(now.getTime() + HOURS * 3600e3).toISOString() } })
/** @param {Island} island @param {Date} now */
export const calmDown = (island, now) => (island.event && Date.parse(island.event.until) <= now.getTime() ? { ...island, event: null } : island)

/** Spreads consecutive issue numbers over the island. @param {number} n */
const scramble = (n) => Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0
