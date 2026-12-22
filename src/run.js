// What the Action does for each event.
import { BUILDINGS } from './buildings.js'
import { USERNAME, isIslandIssue, parseEvent, parseRemoval, parseWish } from './issue.js'
import { allPlots, build, calmDown, celebrate, readIsland, remove } from './island.js'
import { updateReadme } from './readme.js'
import { EVENTS, render, skyAt } from './render.js'

export const FILES = { state: 'island/island.json', image: 'island/island.svg', readme: 'README.md' }

/**
 * @param {{ event: string, payload: any, github: import('./github.js').GitHub, branch: string, now?: Date, log?: (line: string) => void }} input
 */
export async function run({ event, payload, github, branch, now = new Date(), log = console.log }) {
  const issue = event === 'issues' ? payload.issue : null
  if (issue && (payload.action !== 'opened' || !isIslandIssue(issue.title))) return log('Not about the island.')

  // Someone else may commit between our read and our write, so try again from the top.
  for (let attempt = 1; ; attempt++) {
    try {
      return await once()
    } catch (error) {
      if (/** @type {any} */ (error).status !== 422 || attempt === 4) throw error
      log('The branch moved. Trying again.')
    }
  }

  async function once() {
    const ref = await github.call('GET', `git/ref/heads/${branch}`)
    const head = ref.object.sha
    const [state, readme, image] = await Promise.all([FILES.state, FILES.readme, FILES.image].map((f) => github.read(f, head)))
    let island = calmDown(readIsland(state ? JSON.parse(state) : null), now)
    let message = 'Update the light on the island'
    /** @type {(() => Promise<void>) | null} */
    let answer = null

    if (issue) {
      const author = issue.user.login
      const owner = author.toLowerCase() === github.repo.split('/')[0].toLowerCase()
      const leaving = parseRemoval(issue.title)
      if (leaving) {
        const result = remove(island, leaving)
        if (!owner && leaving.toLowerCase() !== author.toLowerCase()) return github.answer(issue.number, 'Only the owner of this profile can take down a building that is not yours.', 'not_planned')
        if (!result.found) return github.answer(issue.number, `${leaving} has no building here.`, 'not_planned')
        island = result.island
        message = `Take down ${leaving}'s building`
        answer = () => github.answer(issue.number, `${leaving}'s building is gone.`, 'completed')
      } else {
        if (issue.user.type === 'Bot' || !USERNAME.test(author)) return github.answer(issue.number, 'The island is for people.', 'not_planned')
        const event = parseEvent(issue.title)
        if (event) {
          island = celebrate(island, event, author, now)
          const what = EVENTS[/** @type {keyof typeof EVENTS} */ (event)]
          message = `${author} sent ${what.toLowerCase()}`
          answer = () => github.answer(issue.number, `${what} over the island for the next six hours, and the plane says who sent it. [Have a look](https://github.com/${github.repo.split('/')[0]}). It can take a few minutes until GitHub shows the new picture.`, 'completed')
          return publish()
        }
        const parsed = parseWish(issue.body ?? '')
        if ('problem' in parsed) {
          return github.answer(issue.number, `I couldn't tell what to build. ${parsed.problem}\n\n[Use the form](https://github.com/${github.repo}/issues/new?template=island.yml) and it works every time.`, 'not_planned')
        }
        const result = build(island, author, parsed.wish, { seed: issue.number, now })
        island = result.island
        const thing = BUILDINGS[parsed.wish.building].label.toLowerCase()
        message = `${author} built ${article(thing)}`
        const lines = [
          `Your ${parsed.wish.colour} ${thing} is up${result.moved ? ', in place of your old building' : ''}. [Have a look](https://github.com/${github.repo.split('/')[0]}). It can take a few minutes until GitHub shows the new picture.`,
          result.areaFull ? 'The spot you wanted was taken, so I picked another one.' : '',
          result.left ? `The island was full. ${result.left} had been here the longest and made room.` : '',
        ]
        answer = () => github.answer(issue.number, lines.filter(Boolean).join('\n\n'), 'completed')
      }
    }

    return publish()

    async function publish() {
      const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: island.timezone }).format(now))
      /** @type {Record<string, string>} */
      const files = {
        [FILES.state]: JSON.stringify(island, null, 2) + '\n',
        [FILES.image]: render({ plots: allPlots(island), sky: skyAt(hour), newest: island.neighbours.at(-1)?.name, event: island.event }),
        [FILES.readme]: updateReadme(readme ?? '', island, { repo: github.repo, image: FILES.image }),
      }
      const before = { [FILES.state]: state, [FILES.image]: image, [FILES.readme]: readme }
      const changed = Object.fromEntries(Object.entries(files).filter(([f, text]) => before[f] !== text))
      if (Object.keys(changed).length) {
        await github.commit(branch, head, changed, message)
        log(message)
      } else log('Nothing changed.')
      await answer?.()
    }
  }
}

/** @param {string} noun */
const article = (noun) => `${/^[aeio]/.test(noun) ? 'an' : 'a'} ${noun}`
