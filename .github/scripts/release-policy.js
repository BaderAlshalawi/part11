module.exports = async ({ context, github, core }) => {
  const hasSkip = message => (message || '').toLowerCase().includes('#skip')
  const commits = context.payload.commits || []
  let skip = commits.some(commit => hasSkip(commit.message)) ||
    hasSkip((context.payload.head_commit && context.payload.head_commit.message))

  // Squash/rebase merges can omit the original PR commit messages.
  const checkedPulls = new Set()
  const shas = new Set([context.sha, ...commits.map(commit => commit.id)])
  for (const sha of shas) {
    if (skip) break
    const pulls = await github.paginate(
      github.rest.repos.listPullRequestsAssociatedWithCommit,
      { ...context.repo, commit_sha: sha, per_page: 100 }
    )
    for (const pull of pulls) {
      if (!pull.merged_at || pull.base.ref !== 'main' || checkedPulls.has(pull.number)) continue
      checkedPulls.add(pull.number)
      const pullCommits = await github.paginate(
        github.rest.pulls.listCommits,
        { ...context.repo, pull_number: pull.number, per_page: 100 }
      )
      if (pullCommits.some(commit => hasSkip(commit.commit.message))) {
        skip = true
        break
      }
    }
  }
  core.setOutput('skip', String(skip))
  core.notice(skip ? 'Deployment and tagging skipped by #skip.' : 'Release allowed.')
}
