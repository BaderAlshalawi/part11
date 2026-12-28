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

Create a GitHub repository for submission and push this directory to its `main`
branch. If the repository is private, add `mluukkai` as a collaborator. Inspect
its Actions tab to confirm both workflows succeed.

## Verification status

The application has been imported and the incorrect Next link has been fixed.
Jest assertions are unchanged; only trailing whitespace was removed from one
test file. After dependencies were installed, the following checks passed:

- `npm run eslint` (with a React version configuration warning).
- `npm run build`.
- `npm test -- --runInBand --watchman=false`: 3 suites, 7 tests passed.

Watchman was disabled for local verification because the agent cannot access
its state directory. The development server and Playwright's production server
were blocked by the agent session's port restrictions (`listen EPERM`), so browser
tests remain unverified. Run `npm run test:e2e` in a normal terminal to verify them.
No GitHub repository or workflow run has been created.
