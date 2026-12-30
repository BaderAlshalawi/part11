# Full Stack Open — Part 11

Example application: https://github.com/fullstack-hy2020/full-stack-open-pokedex

## Local commands

Use Node 24. Install dependencies with `npm ci`.

- `npm start`: start the Webpack development server.
- `npm run eslint`: lint JavaScript and React files.
- `npm test -- --runInBand`: run the Jest component tests.
- `npm run build`: create the production bundle in `dist/`.
- `npm run start-prod`: serve the production bundle on port 5000.
- `npx playwright install chromium`: install the browser for end-to-end tests.
- `npm run test:e2e`: build, start the production server and run the browser tests.

The browser tests check the front page and navigation to Ivysaur's abilities.
They use the live PokeAPI, so they require internet access. Jest excludes the
`e2e-tests` directory.

## GitHub Actions

Both workflows run on pushes to `main`:

- `.github/workflows/hello.yml`: print Hello World, the date and `ls -l`.
  Checkout is intentionally omitted to demonstrate the empty runner workspace.
- `.github/workflows/pipeline.yml`: check out the application, configure Node 24,
  install dependencies, lint, build, run Jest and run Playwright with Chromium.
  It also checks PRs opened, updated or reopened against `main`. Deployment and
  patch-version tags run only on successful pushes to `main` without `#skip`.

Create a GitHub repository for submission and push this directory to its `main`
branch. If the repository is private, add `mluukkai` as a collaborator. Inspect
its Actions tab to confirm both workflows succeed.

## Keeping green — exercises 11.13–11.17

See [the setup and verification guide](docs/keeping-green.md) for the initial
main-branch trigger update, PR workflow, version tags, `#skip` verification and
activation of the supplied branch-protection ruleset. The ruleset file must be
applied in GitHub; committing it alone does not enable protection.

## Fly.io deployment — exercises 11.10–11.12

Deployed app: [Pokedex on Fly.io](https://part11-baderalshalawi.fly.dev).
The manual deployment succeeded on December 30, 2026, using Fly CLI 0.5.44.
Fly reported that the Machine started successfully and DNS was verified.
Independent checks of the public endpoints are still pending.

The app serves `/version` (`1`) and `/health` (`ok`) from Express in production.
The Dockerfile builds with Node 24 and runs the production server as a non-root
user. Fly listens on port 5001. The app finishes active requests on SIGTERM.

### First manual deployment

Install the [Fly CLI](https://docs.fly.io/flyctl/install) and sign in:

```sh
brew install flyctl
fly auth login
```

From this repository's root, create the app using the supplied configuration:

```sh
fly launch --copy-config --no-deploy --ha=false --no-db --no-redis --no-object-storage
```

Keep the app name `part11-baderalshalawi` and region `fra`. Review the planned
resources before confirming. If the name is unavailable, choose another name and
update the health-check URL in `.github/workflows/pipeline.yml` and this README.
No database, Redis instance or object store is needed.

Validate the resulting configuration and deploy:

```sh
fly config validate
fly deploy --remote-only --ha=false
fly checks list
```

Keep `fly logs` open in another terminal during deployment. Verify the homepage,
`/health` and `/version` at the actual URL. The Docker build creates `dist/` on
the remote builder, so a local Docker daemon is not required for this command.

### Automatic deployment

Generate an app-scoped deploy token:

```sh
fly tokens create deploy --expiry 720h
```

Save the entire output token, including the `FlyV1 ` prefix if present, as
`FLY_API_TOKEN` in this repository's
[Actions secrets](https://github.com/BaderAlshalawi/part11/settings/secrets/actions).
Do not commit the token. It expires after 30 days; replace the secret when needed.

After the manual deployment and secret setup, commit and push the deployment
files. The `deploy_fly` job waits for lint, build, Jest and Playwright to pass,
then deploys. It fails explicitly if the token is missing or deployment fails.
Deployments are serialized, and the public `/health` response is checked afterward.

### Health-check exercise

`fly.toml` uses `[[http_service.checks]]` for `/health` and the `canary` strategy.
Fly starts a new canary and checks its health before rolling out the release.
See the [configuration reference](https://docs.fly.io/reference/configuration).

Once a healthy release is live:

1. Record the current `/version` response.
2. Temporarily change `/health` to `res.status(500).send('unhealthy')` and change
   `/version` to a different marker such as `2-broken`.
3. Commit and push. Confirm that the CI checks pass but Fly deployment fails.
4. Check `fly logs` and `fly checks list`; verify that the public app still serves
   the previous version, without the `2-broken` marker.
5. Restore `/health` to `ok`, set `/version` to `2`, commit and push again.
6. Confirm deployment succeeds and the public endpoints return `ok` and `2`.

This failure-and-recovery exercise has not been performed yet. Leave the final
application healthy before moving on to Render.

## Verification status

The original CI run on commit `a769db4` passed on GitHub, including both browser
tests: [pipeline run](https://github.com/BaderAlshalawi/part11/actions/runs/52297848552).

After adding the Fly deployment code, these local checks passed:

- `npm run eslint` (with the existing React version configuration warning).
- `npm run build`.
- `npm test -- --runInBand --watchman=false`: 3 suites, 7 tests passed.
- TOML and workflow YAML parsing, and `node --check app.js`.

The Docker image built successfully and the initial manual Fly deployment
succeeded, as confirmed by the provided deployment log. The repository owner
reported that the automatic Fly deployment was green. Public endpoint responses
and the deliberate health-check failure/recovery remain independently unverified.
The agent terminal cannot reach GitHub or Fly.io, and browser access was
unavailable during verification.

Render setup will follow after the Fly deployment and health-check exercise.

Documentation changes can use #skip to avoid a release.
