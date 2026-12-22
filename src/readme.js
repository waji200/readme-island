import { BUILDINGS } from './buildings.js'
import { EVENTS } from './render.js'

/** The 3D version. It reads the island of whoever is named after the question mark. */
export const PAGE = 'https://waji200.github.io/readme-island/'
const START = '<!-- island:start -->'
const END = '<!-- island:end -->'

/** Puts the island between its two markers, or at the top if they are missing.
 * @param {string} readme @param {import('./island.js').Island} island @param {{ repo: string, image: string }} options */
export function updateReadme(readme, island, { repo, image }) {
  const link = `https://github.com/${repo}/issues/new?template=island.yml`
  const send = (/** @type {string} */ kind) => `<a href="https://github.com/${repo}/issues/new?title=${encodeURIComponent(`island: ${kind}`)}&body=${encodeURIComponent('Press the green button and look at the island in a minute.')}">${EVENTS[/** @type {keyof typeof EVENTS} */ (kind)]}</a>`
  const tour = `${PAGE}?${repo.split('/')[0]}`
  const newest = island.neighbours.slice(-3).reverse().map((n) => `<a href="https://github.com/${n.name}">${n.name}</a>'s ${BUILDINGS[n.building].label.toLowerCase()}`)
  const people = island.total === 0 ? 'Nobody lives here yet. Be the first.' : `${island.total} ${island.total === 1 ? 'person has' : 'people have'} built here. Newest: ${newest.join(', ')}.`
  const block = [
    START,
    `<a href="${tour}"><img src="${image}" width="100%" alt="An island floating in the sky, with a mountain, a train, a lake with a waterfall, and houses that visitors have built."></a>`,
    '',
    `<p align="center"><b><a href="${tour}">Walk around it in 3D</a></b> · <b><a href="${link}">Build something</a></b> · Send ${Object.keys(EVENTS).map(send).join(', ')}<br>${people}</p>`,
    END,
  ].join('\n')
  const from = readme.indexOf(START)
  const to = readme.indexOf(END)
  if (from < 0 || to < from) return `${block}\n\n${readme}`
  return readme.slice(0, from) + block + readme.slice(to + END.length)
}
