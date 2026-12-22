import { BUILDINGS } from './buildings.js'

const START = '<!-- island:start -->'
const END = '<!-- island:end -->'

/** Puts the island between its two markers, or at the top if they are missing.
 * @param {string} readme @param {import('./island.js').Island} island @param {{ repo: string, image: string }} options */
export function updateReadme(readme, island, { repo, image }) {
  const link = `https://github.com/${repo}/issues/new?template=island.yml`
  const newest = island.neighbours.slice(-3).reverse().map((n) => `<a href="https://github.com/${n.name}">${n.name}</a>'s ${BUILDINGS[n.building].label.toLowerCase()}`)
  const people = island.total === 0 ? 'Nobody lives here yet. Be the first.' : `${island.total} ${island.total === 1 ? 'person has' : 'people have'} built here. Newest: ${newest.join(', ')}.`
  const block = [
    START,
    `<a href="${link}"><img src="${image}" width="800" alt="A small island floating in the sky, with houses, trees and a waterfall. Visitors add the buildings."></a>`,
    '',
    `<p align="center"><b><a href="${link}">Build something on the island</a></b><br>${people}</p>`,
    END,
  ].join('\n')
  const from = readme.indexOf(START)
  const to = readme.indexOf(END)
  if (from < 0 || to < from) return `${block}\n\n${readme}`
  return readme.slice(0, from) + block + readme.slice(to + END.length)
}
