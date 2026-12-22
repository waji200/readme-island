// Reads what a visitor asked for. Issues are written by strangers, so only
// answers from our own lists get through. Nothing else in the text is used.
import { BUILDINGS } from './buildings.js'
import { EVENTS } from './render.js'
import { AREAS, COLOURS, PLOTS } from './world.js'

/** GitHub's own rule for usernames. */
export const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

/** @param {string} title */
export const isIslandIssue = (title) => /^island\b/i.test(title.trim())

/** @param {string} body @returns {{ wish: import('./island.js').Wish } | { problem: string }} */
export function parseWish(body) {
  const answers = new Map()
  for (const [, heading, answer] of body.replace(/\r/g, '').matchAll(/^### ([^\n]+)\n+([^\n]*)/gm)) answers.set(heading.trim().toLowerCase(), answer.trim())
  const building = byLabel(answers.get('building'), Object.entries(BUILDINGS).map(([id, b]) => [id, b.label]))
  const colour = byLabel(answers.get('colour'), Object.keys(COLOURS).map((id) => [id, id]))
  if (!building) return { problem: `I can build ${list(Object.values(BUILDINGS).map((b) => b.label.toLowerCase()))}.` }
  if (!colour) return { problem: `The colours are ${list(Object.keys(COLOURS))}.` }
  return { wish: { building, colour, area: byLabel(answers.get('where'), Object.entries(AREAS).map(([id, a]) => [id, a.label])) ?? 'any', plot: PLOTS.find((p) => p === answers.get('plot')?.toUpperCase()) ?? null } }
}

/** The owner can take a building down with an issue titled "island: remove <name>".
 * @param {string} title @returns {string | null} */
export function parseRemoval(title) {
  const name = title.trim().match(/^island:\s*remove\s+@?(\S+)$/i)?.[1]
  return name && USERNAME.test(name) ? name : null
}

/** Anyone can set something off with "island: fireworks". @param {string} title */
export const parseEvent = (title) => Object.keys(EVENTS).find((kind) => title.trim().toLowerCase() === `island: ${kind}`) ?? null

/** @param {string | undefined} answer @param {(string | readonly string[])[][] | [string, string][]} options */
function byLabel(answer, options) {
  return options.find(([, label]) => String(label).toLowerCase() === answer?.toLowerCase())?.[0]?.toString() ?? null
}

/** @param {string[]} items */
const list = (items) => `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`

/** The form visitors fill in, as YAML for .github/ISSUE_TEMPLATE. */
export function issueForm() {
  const dropdown = (/** @type {string} */ label, /** @type {string[]} */ options) =>
    `  - type: dropdown\n    attributes:\n      label: ${label}\n      options:\n${options.map((o) => `        - ${JSON.stringify(o)}`).join('\n')}\n      default: 0\n    validations:\n      required: true\n`
  const capital = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1)
  return (
    'name: Build on the island\n' +
    'description: Pick a building and it goes up on the profile page in about a minute.\n' +
    'title: "island: build"\n' +
    'body:\n' +
    dropdown('Building', Object.values(BUILDINGS).map((b) => b.label)) +
    dropdown('Colour', Object.keys(COLOURS).map(capital)) +
    dropdown('Where', Object.values(AREAS).map((a) => a.label)) +
    '  - type: markdown\n    attributes:\n      value: Everyone has one building. Build again to swap it for a new one.\n'
  )
}
