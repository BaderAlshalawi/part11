const runPolicy = require('../.github/scripts/release-policy')

const check = async ({ messages = ['Update app'], pulls = [], pullMessages = [], fail = false } = {}) => {
  const core = { setOutput: jest.fn(), notice: jest.fn() }
  const reposMethod = jest.fn()
  const pullsMethod = jest.fn()
  const github = {
    rest: {
      repos: { listPullRequestsAssociatedWithCommit: reposMethod },
      pulls: { listCommits: pullsMethod }
    },
    paginate: jest.fn(async method => {
      if (fail) throw new Error('GitHub API unavailable')
      return method === reposMethod ? pulls : pullMessages.map(message => ({ commit: { message } }))
    })
  }
  const context = {
    repo: { owner: 'example', repo: 'pokedex' },
    sha: 'head',
    payload: {
      commits: messages.map((message, index) => ({ id: `commit-${index}`, message })),
      head_commit: { message: messages[messages.length - 1] }
    }
  }
  await runPolicy({ context, github, core })
  return { core, github, pullsMethod }
}

describe('Release policy', () => {
  test('allows a normal main push without an associated pull request', async () => {
    const { core } = await check()
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'false')
  })

  test('skips the whole push when an earlier commit contains #skip', async () => {
    const { core, github } = await check({ messages: ['Docs #skip', 'Merge pull request'] })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'true')
    expect(github.paginate).not.toHaveBeenCalled()
  })

  test('recognizes markers in multiline messages regardless of capitalization', async () => {
    const { core } = await check({ messages: ['Update docs\n\n#SKIP'] })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'true')
  })

  test('finds #skip in original commits after a squash merge removes the marker', async () => {
    const { core } = await check({
      messages: ['Update documentation (#7)'],
      pulls: [{ number: 7, merged_at: '2026-12-30', base: { ref: 'main' } }],
      pullMessages: ['Update docs #skip', 'Fix spelling']
    })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'true')
  })

  test('reads each merged pull request only once across a multi-commit push', async () => {
    const { core, github, pullsMethod } = await check({
      messages: ['First change', 'Second change'],
      pulls: [{ number: 7, merged_at: '2026-12-30', base: { ref: 'main' } }],
      pullMessages: ['First change', 'Second change']
    })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'false')
    expect(github.paginate.mock.calls.filter(([method]) => method === pullsMethod)).toHaveLength(1)
  })

  test('ignores unmerged pull requests', async () => {
    const { core } = await check({
      pulls: [{ number: 7, merged_at: null, base: { ref: 'main' } }],
      pullMessages: ['Future work #skip']
    })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'false')
  })

  test('ignores pull requests merged into another base branch', async () => {
    const { core } = await check({
      pulls: [{ number: 7, merged_at: '2026-12-30', base: { ref: 'development' } }],
      pullMessages: ['Other branch #skip']
    })
    expect(core.setOutput).toHaveBeenCalledWith('skip', 'false')
  })

  test('fails the check if the GitHub API cannot establish the release policy', async () => {
    await expect(check({ fail: true })).rejects.toThrow('GitHub API unavailable')
  })
})
