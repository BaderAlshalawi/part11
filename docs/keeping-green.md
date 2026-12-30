# Keeping green — exercises 11.13–11.17

The workflow is prepared locally. Publishing the initial trigger, opening and
merging the PR, creating tags on GitHub, and activating branch protection still
require the repository owner to run the commands below. The agent cannot reach
GitHub from this terminal or access the browser in this session.

## 1. Put the PR trigger on main first

The course requires this before creating the feature branch. The bootstrap patch
contains only the PR trigger and the guard that prevents PR deployments. The
remaining changes stay in your working directory for the feature branch.

Run from the repository root, while still on `main`:

```sh
git apply --cached docs/enable-pr-checks.patch
git diff --cached
git commit -m "Enable pull request checks"
git push
```

This patch was checked against commit `b9c2843`. Do not run it again after the
bootstrap commit has been made. If it no longer applies, check the current
workflow before proceeding.

## 2. Create the PR with the remaining changes

```sh
git switch -c ci/keeping-green
git add .github/workflows/pipeline.yml .github/scripts/release-policy.js .github/rulesets/main.json test/ReleasePolicy.jest.spec.js docs/enable-pr-checks.patch docs/keeping-green.md README.md
git commit -m "Add guarded releases and main branch protection configuration"
git push -u origin ci/keeping-green
gh pr create --base main --head ci/keeping-green --title "Keep main green" --body "Run CI on pull requests. Deploy and patch-tag successful main pushes unless a commit contains #skip. Includes an importable main-branch ruleset. Validation: lint and 15 Jest tests passed."
```

Leave the PR open until checks finish. `simple_deployment_pipeline` must pass;
`Deploy to Fly.io` and `Tag release` must be skipped. To exercise the synchronize
event, make a small documentation change on the branch, commit and push it, then
check that CI runs again without deployment or tagging.

## 3. Activate main protection

The JSON file is a configuration to apply, not an automatically active rule.
After the PR check has appeared, run this once:

```sh
gh api --method POST repos/BaderAlshalawi/part11/rulesets --input .github/rulesets/main.json
```

Alternatively, open repository Settings → Rules → Rulesets and import
`.github/rulesets/main.json`. Confirm that enforcement is **Active**, the target
is the default branch, and `simple_deployment_pipeline` is required.

The ruleset requires a PR, passing CI and an up-to-date branch; it blocks force
pushes and deletion of main. It requires zero review approvals so a solo course
repository can still be merged. Do not require `hello_world_job`, deployment or
tagging checks: they do not run on PRs.

## 4. Merge and verify deployment and tagging

After confirming the deployment guard and passing checks:

```sh
gh pr merge ci/keeping-green --merge
```

Check the main-branch Actions run. The order is CI → Fly deployment and public
health check → version tag. The default bump is patch, with `v`-prefixed Git
tags. `package.json` is not rewritten by the tag action. Only the tagging job
receives `contents: write`; a repository-wide write permission is unnecessary.

The third-party action is pinned to the commit for release 1.75.0:
`4ed44965e0db8dab2b466a16da04aec3cc312fd8`. See its
[release history](https://github.com/anothrNick/github-tag-action/releases).

After the run finishes:

```sh
git switch main
git pull --ff-only
git fetch --tags
git tag --sort=-version:refname
```

## 5. Verify #skip

Create another documentation PR with `#skip` in one of its commit messages.
CI must pass on that PR. Merge it, then confirm that main's CI passes while
deployment and tagging are skipped. Record the last tag and app `/version`
before and after to show that neither changed.

The release policy checks all messages in the push and the original commits of
associated PRs merged into main. It therefore also handles squash merges whose
final message omits the marker. API errors fail the CI check instead of allowing
an unverified release. `#skip` skips release work only; lint, build and tests
still run.

## Local verification

- Lint passed with the existing React version configuration warning.
- All 15 Jest tests passed, including eight release-policy cases.
- Seven deployment/tag condition scenarios passed, including PRs, other branches,
  skip markers, a missing policy result and a failed deployment.
- Workflow YAML, ruleset JSON and the bootstrap patch were checked locally.

GitHub execution, a new release tag and active protection remain pending until
the steps above are completed. The earlier Fly health-check failure/recovery
exercise is also still pending verification.
