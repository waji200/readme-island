import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { BUILDINGS } from '../src/buildings.js'
import { GitHub } from '../src/github.js'
import { build, readIsland } from '../src/island.js'
import { issueForm, parseRemoval, parseWish } from '../src/issue.js'
import { EVENTS, SKIES, render, skyAt } from '../src/render.js'
import { FILES, run } from '../src/run.js'
import { AREAS, COLOURS, PLOTS, kind, cell } from '../src/world.js'

const now = new Date('2026-12-22T09:00:00Z')
const form = (building = 'House', colour = 'Teal', where = 'Anywhere') => `### Building\n\n${building}\n\n### Colour\n\n${colour}\n\n### Where\n\n${where}`

/** A repository in memory that answers the same calls as GitHub. */
function fakeGitHub(files = {}, { busy = 0 } = {}) {
  const world = { files: { 'README.md': '# Hello\n', ...files }, commits: [], comments: [], closed: [] }
  let trees = {}
  let sha = 0
  const fetch = async (url, { method, body }) => {
    const route = url.replace('https://api.github.com/repos/ann/ann/', '')
    const data = body ? JSON.parse(body) : null
    const reply = (json, status = 200) => ({ status, ok: status < 400, json: async () => json, text: async () => JSON.stringify(json) })
    if (route.startsWith('contents/')) {
      const text = world.files[route.slice(9).split('?')[0]]
      return text === undefined ? reply({}, 404) : reply({ content: Buffer.from(text).toString('base64') })
    }
    if (route === 'git/ref/heads/main') return reply({ object: { sha: `c${sha}` } })
    if (route.startsWith('git/commits/')) return reply({ tree: { sha: 't' } })
    if (route === 'git/trees') { trees = Object.fromEntries(data.tree.map((f) => [f.path, f.content])); return reply({ sha: 't1' }) }
    if (route === 'git/commits') { world.pending = data.message; return reply({ sha: `c${sha + 1}` }) }
    if (route === 'git/refs/heads/main') {
      if (busy-- > 0) return reply({ message: 'Update is not a fast forward' }, 422)
      sha++
      Object.assign(world.files, trees)
      world.commits.push(world.pending)
      return reply({})
    }
    if (/issues\/\d+\/comments/.test(route)) { world.comments.push(data.body); return reply({}, 201) }
    if (/issues\/\d+$/.test(route) && method === 'PATCH') { world.closed.push(data.state_reason); return reply({}) }
    throw new Error(`Unexpected call: ${method} ${route}`)
  }
  return { world, github: new GitHub({ token: 't', repo: 'ann/ann', fetch }) }
}
const open = (github, login, body, { title = 'island: build', number = 1, type = 'User' } = {}) =>
  run({ event: 'issues', branch: 'main', github, now, log: () => {}, payload: { action: 'opened', issue: { number, title, body, user: { login, type } } } })

test('a visitor builds: picture, state and README change in one commit, the issue gets an answer', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', form('Lighthouse', 'Violet', 'By the water'))
  assert.deepEqual(world.commits, ['bo built a lighthouse'])
  const state = JSON.parse(world.files[FILES.state])
  assert.equal(state.neighbours[0].name, 'bo')
  assert.equal(state.neighbours[0].since, '2026-12-22')
  assert.match(world.files[FILES.image], /<title>bo<\/title>/)
  assert.match(world.files['README.md'], /1 person has built here\. Newest: <a href="https:\/\/github\.com\/bo">bo<\/a>'s lighthouse/)
  assert.match(world.files['README.md'], /# Hello/)
  assert.match(world.comments[0], /violet lighthouse is up/)
  assert.deepEqual(world.closed, ['completed'])
})

test('asking again replaces the building instead of adding one', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', form('House'))
  await open(github, 'Bo', form('Windmill'), { number: 2 })
  const state = JSON.parse(world.files[FILES.state])
  assert.equal(state.neighbours.length, 1)
  assert.equal(state.neighbours[0].building, 'windmill')
  assert.equal(state.total, 1)
})

test('text from strangers never reaches the page', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'eve', form('<script>alert(1)</script>'))
  await open(github, 'eve', `${form()}\n\n### Building\n\n\${{ secrets.X }}`)
  await open(github, 'x"><img src=x>', form())
  await open(github, 'robot', form(), { type: 'Bot' })
  assert.equal(world.commits.length, 0)
  assert.equal(world.comments.length, 4)
  assert.ok(world.comments.every((c) => !c.includes('script') && !c.includes('secrets')))
  assert.deepEqual(new Set(world.closed), new Set(['not_planned']))
})

test('other issues are left alone', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', 'Your site is down', { title: 'Bug' })
  assert.deepEqual([world.commits, world.comments], [[], []])
})

test('only the owner can take down what someone else built', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', form())
  await open(github, 'cy', '', { title: 'island: remove bo' })
  assert.equal(JSON.parse(world.files[FILES.state]).neighbours.length, 1)
  await open(github, 'ann', '', { title: 'island: remove @bo' })
  assert.equal(JSON.parse(world.files[FILES.state]).neighbours.length, 0)
  assert.equal(parseRemoval('island: remove a b'), null)
})

test('a visitor can pick the exact plot, and gets another one when it is taken', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', `${form()}\n\n### Plot\n\nh9`)
  await open(github, 'cy', `${form()}\n\n### Plot\n\nH9`, { number: 2 })
  await open(github, 'di', `${form()}\n\n### Plot\n\nA1`, { number: 3 }) // the mountain
  const { neighbours } = JSON.parse(world.files[FILES.state])
  assert.equal(neighbours[0].plot, 'H9')
  assert.notEqual(neighbours[1].plot, 'H9')
  assert.ok(PLOTS.includes(neighbours[2].plot))
  assert.match(world.comments[1], /taken/)
  assert.doesNotMatch(world.comments[0], /taken/)
})

test('fireworks go up, name the sender, and end by themselves', async () => {
  const { world, github } = fakeGitHub()
  await open(github, 'bo', 'anything <b>', { title: 'island: fireworks' })
  assert.deepEqual(world.commits, ['bo sent fireworks'])
  assert.match(world.files[FILES.image], /class="bang"/)
  assert.match(world.files[FILES.image], /Fireworks by bo/)
  await run({ event: 'schedule', payload: {}, branch: 'main', github, now: new Date(now.getTime() + 7 * 3600e3), log: () => {} })
  assert.doesNotMatch(world.files[FILES.image], /class="bang"/)
  assert.equal(JSON.parse(world.files[FILES.state]).event, null)
})

test('all that can happen can be drawn, by day and by night', () => {
  const quiet = render({ plots: [] })
  for (const kind of Object.keys(EVENTS)) for (const sky of ['day', 'night']) {
    const svg = render({ plots: [], sky, event: { kind, by: 'bo' } })
    assert.doesNotMatch(svg, /NaN|undefined/)
    assert.notEqual(svg, quiet)
  }
})

test('nobody can build on the rails, in the lake or on the mountain', () => {
  assert.ok(PLOTS.length > 75)
  for (const p of PLOTS) assert.match(kind(cell(p).col, cell(p).row), /[.^]/)
})

test('it tries again when another commit got in first', async () => {
  const { world, github } = fakeGitHub({}, { busy: 2 })
  await open(github, 'bo', form())
  assert.equal(world.commits.length, 1)
  assert.equal(world.comments.length, 1)
})

test('the schedule commits only when the light changes', async () => {
  const { world, github } = fakeGitHub({ [FILES.state]: '{"timezone":"Asia/Karachi"}' })
  const tick = (iso) => run({ event: 'schedule', payload: {}, branch: 'main', github, now: new Date(iso), log: () => {} })
  await tick('2026-12-22T06:00:00Z') // 11:00 in Karachi
  await tick('2026-12-22T07:00:00Z')
  assert.equal(world.commits.length, 1)
  await tick('2026-12-22T17:00:00Z') // 22:00 in Karachi
  assert.deepEqual(world.commits.length, 2)
  assert.match(world.files[FILES.image], /class="beam"|class="k"/)
})

test('a full island keeps going: the longest-standing neighbour makes room', () => {
  let island = readIsland({ landmarks: [{ plot: 'K7', building: 'lighthouse', colour: 'coral', name: 'x' }] })
  const wish = { building: 'house', colour: 'teal', area: 'any' }
  for (let i = 0; i < PLOTS.length - 1; i++) {
    const r = build(island, `user${i}`, wish, { seed: i, now })
    assert.equal(r.left, null)
    island = r.island
  }
  assert.equal(new Set(island.neighbours.map((n) => n.plot)).size, PLOTS.length - 1)
  const next = build(island, 'late', wish, { seed: 99, now })
  assert.equal(next.left, 'user0')
  assert.equal(next.island.neighbours.length, PLOTS.length - 1)
  assert.equal(next.island.total, PLOTS.length)
  assert.ok(next.island.neighbours.every((n) => n.plot !== 'K7'))
})

test('every area has room on an empty island', () => {
  for (const area of Object.keys(AREAS)) {
    const start = readIsland({ landmarks: [{ plot: 'K7', building: 'house', colour: 'coral', name: 'x' }] })
    assert.equal(build(start, 'bo', { building: 'house', colour: 'teal', area }, { seed: 5, now }).areaFull, false, area)
  }
})

test('the form offers exactly what the parser understands', () => {
  const yaml = issueForm()
  for (const { label } of Object.values(BUILDINGS)) {
    assert.ok(yaml.includes(JSON.stringify(label)))
    for (const { label: where } of Object.values(AREAS)) assert.ok('wish' in parseWish(form(label, 'Coral', where)))
  }
  for (const colour of Object.keys(COLOURS)) assert.equal(parseWish(form('House', colour)).wish.colour, colour)
  assert.equal(parseWish(form().replaceAll('\n', '\r\n')).wish.building, 'house')
})

test('every building draws in every light, with sane numbers and no outside resources', () => {
  const plots = Object.keys(BUILDINGS).map((building, i) => ({ plot: PLOTS[i * 3], building, colour: 'coral', name: `a<b>&"${i}`, url: 'x' }))
  for (const sky of Object.keys(SKIES)) {
    const svg = render({ plots, sky })
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|a<b>/)
    assert.doesNotMatch(svg, /<script|<foreignObject|href="(?!#)|url\((?!#)/)
    assert.ok(svg.length < 900_000, `${sky} is ${svg.length} bytes`)
    assert.equal(svg, render({ plots, sky }))
  }
  assert.deepEqual([4, 6, 12, 18, 23].map(skyAt), ['night', 'dawn', 'day', 'dusk', 'night'])
})

test('init sets up a profile repository and keeps the README that is there', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'island-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  fs.writeFileSync(path.join(dir, 'README.md'), '# Hi, I am Ann\n')
  const cli = path.join(import.meta.dirname, '../src/cli.js')
  const init = () => execFileSync(process.execPath, [cli, 'init', '--repo', 'ann/ann', '--timezone', 'Europe/Lisbon'], { cwd: dir })
  init()
  init()
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8')
  assert.equal(readme.match(/island:start/g).length, 1)
  assert.match(readme, /# Hi, I am Ann/)
  assert.match(fs.readFileSync(path.join(dir, '.github/workflows/island.yml'), 'utf8'), /waji200\/readme-island/)
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, FILES.state), 'utf8')).timezone, 'Europe/Lisbon')
})
