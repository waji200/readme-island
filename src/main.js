import fs from 'node:fs'
import { GitHub } from './github.js'
import { run } from './run.js'

const { GITHUB_REPOSITORY = '', GITHUB_EVENT_NAME = '', GITHUB_EVENT_PATH = '', GITHUB_API_URL } = process.env
const payload = JSON.parse(fs.readFileSync(GITHUB_EVENT_PATH, 'utf8'))
const token = process.env.INPUT_TOKEN ?? ''

try {
  await run({
    event: GITHUB_EVENT_NAME,
    payload,
    branch: payload.repository.default_branch,
    github: new GitHub({ token, repo: GITHUB_REPOSITORY, api: GITHUB_API_URL }),
  })
} catch (error) {
  console.log(`::error::${String(/** @type {Error} */ (error).message).replace(/\r?\n/g, ' ')}`)
  process.exitCode = 1
}
