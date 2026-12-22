// The few GitHub API calls this needs, without a client library.

export class GitHub {
  /** @param {{ token: string, repo: string, api?: string, fetch?: typeof fetch }} options */
  constructor({ token, repo, api = 'https://api.github.com', fetch: request = fetch }) {
    this.repo = repo
    /** @param {string} method @param {string} path @param {unknown} [body] @returns {Promise<any>} */
    this.call = async (method, path, body) => {
      const response = await request(`${api}/repos/${repo}/${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (response.status === 404 && method === 'GET') return null
      if (!response.ok) throw Object.assign(new Error(`GitHub answered ${response.status} to ${method} ${path}: ${await response.text()}`), { status: response.status })
      return response.status === 204 ? null : response.json()
    }
  }

  /** @param {string} path @param {string} ref @returns {Promise<string | null>} */
  async read(path, ref) {
    const file = await this.call('GET', `contents/${encodeURI(path)}?ref=${ref}`)
    return file ? Buffer.from(file.content, 'base64').toString('utf8') : null
  }

  /** Writes several files as one commit. @param {string} branch @param {string} parent @param {Record<string, string>} files @param {string} message */
  async commit(branch, parent, files, message) {
    const base = await this.call('GET', `git/commits/${parent}`)
    const tree = await this.call('POST', 'git/trees', {
      base_tree: base.tree.sha,
      tree: Object.entries(files).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })),
    })
    const commit = await this.call('POST', 'git/commits', { message, tree: tree.sha, parents: [parent] })
    await this.call('PATCH', `git/refs/heads/${branch}`, { sha: commit.sha })
  }

  /** @param {number} issue @param {string} body @param {'completed' | 'not_planned'} reason */
  async answer(issue, body, reason) {
    await this.call('POST', `issues/${issue}/comments`, { body })
    await this.call('PATCH', `issues/${issue}`, { state: 'closed', state_reason: reason })
  }
}
