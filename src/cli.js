#!/usr/bin/env node
// Sets up an island in a profile repository, or previews one.
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { issueForm } from './issue.js'
import { allPlots, readIsland } from './island.js'
import { updateReadme } from './readme.js'
import { SKIES, render, skyAt } from './render.js'
import { FILES } from './run.js'

const HELP = `
  readme-island init       add an island to the profile repository in this folder
  readme-island preview    draw island/island.json as it looks at each time of day

  --timezone <name>        for example Europe/Lisbon. The default is this computer's
  --repo <owner/name>      the default is read from git
`
const WORKFLOW = `name: Island
on:
  issues:
    types: [opened]
  schedule:
    - cron: "7 */3 * * *" # so that the light follows your day
  workflow_dispatch:
permissions:
  contents: write
  issues: write
concurrency:
  group: island
jobs:
  island:
    if: github.event_name != 'issues' || startsWith(github.event.issue.title, 'island')
    runs-on: ubuntu-latest
    steps:
      - uses: waji200/readme-island@main
`

const { values, positionals } = parseArgs({ allowPositionals: true, options: { timezone: { type: 'string' }, repo: { type: 'string' }, help: { type: 'boolean', short: 'h' } } })
const command = values.help ? 'help' : positionals[0]
if (command === 'init') init()
else if (command === 'preview') preview()
else console.log(HELP)

function init() {
  const repo = values.repo ?? repoFromGit()
  if (!repo) {
    console.error('\n  Run this inside your profile repository, or add --repo yourname/yourname\n')
    process.exit(2)
  }
  const timezone = values.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const existing = fs.existsSync(FILES.state) ? JSON.parse(fs.readFileSync(FILES.state, 'utf8')) : { landmarks: [{ plot: 'K7', building: 'lighthouse', colour: 'coral', name: 'the lighthouse' }] }
  const island = readIsland({ ...existing, timezone: values.timezone ?? existing.timezone ?? timezone })
  const readme = fs.existsSync(FILES.readme) ? fs.readFileSync(FILES.readme, 'utf8') : ''
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: island.timezone }).format(new Date()))
  const files = {
    '.github/workflows/island.yml': WORKFLOW,
    '.github/ISSUE_TEMPLATE/island.yml': issueForm(),
    [FILES.state]: JSON.stringify(island, null, 2) + '\n',
    [FILES.image]: render({ plots: allPlots(island), sky: skyAt(hour) }),
    [FILES.readme]: updateReadme(readme, island, { repo, image: FILES.image }),
  }
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(file) || '.', { recursive: true })
    fs.writeFileSync(file, text)
    console.log(`  + ${file}`)
  }
  console.log('\n  Commit and push these, and the island is live.\n')
}

function preview() {
  const file = positionals[1] ?? FILES.state
  const island = readIsland(JSON.parse(fs.readFileSync(file, 'utf8')))
  for (const sky of Object.keys(SKIES)) {
    const out = path.join(path.dirname(file), `preview-${sky}.svg`)
    fs.writeFileSync(out, render({ plots: allPlots(island), sky }))
    console.log(`  ${out}`)
  }
}

function repoFromGit() {
  const config = fs.existsSync('.git/config') ? fs.readFileSync('.git/config', 'utf8') : ''
  return config.match(/github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\s/)?.[1] ?? null
}
