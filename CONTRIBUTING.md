# Contributing

Use English for code, comments, documentation, and commit messages.

## Contribution workflow

1. Identify the affected module and describe the problem or proposed change.
   For substantial work, use an issue or discussion to establish context.
2. Start from an up-to-date `staging`. Work on `staging` or use a separate
   branch for experimental or long-running work that should not be released
   with the rest of `staging`.
3. Make a focused change and check affected entry points, callers and generated
   output. Make compatibility, content and deployment changes clear to reviewers.
4. Run the relevant checks below. Inspect `git diff --check`, `git diff` and
   `git status --short`, including new files. Record any unavailable or failing
   checks and their reasons.
5. Stage the intended files, review `git diff --cached` and commit according
   to the scope rules below. Split changes across scopes into separate commits.
6. Share the change for review using the pull request template. Describe the
   result, verification and any migration, CMS or deployment steps.

When `staging` is ready for release, open a pull request from `staging` to
`main` and wait for applicable CI checks. After merging, bring `main` back
into `staging` before the next release. `main` is the production branch.
Site previews and deployments depend on external Cloudflare configuration.
Repository CI does not deploy the site.

## Repository map and scopes

Choose the scope for the module whose behavior or source changes. The
`frontend/` and `contracts/` directories organize modules and do not define
commit boundaries.

| Scope | Main location or responsibility |
| --- | --- |
| `web` | `frontend/web/`: public pages, build, Worker, web QA and editorial delivery |
| `app` | `frontend/app/` and App-specific changes |
| `tools` | `frontend/tools/` and frozen data tools under `frontend/web/archive/tools/` |
| `studio` | `frontend/studio/` and Studio-specific work |
| `main-protocol` | `contracts/main-protocol/` |
| `score-as-a-service` | `contracts/score-as-a-service/` |
| `darwin-score-module` | `contracts/darwin-score-module/` |
| `agora-governor-fork` | `contracts/agora-governor-fork/` |
| `wallets` | `contracts/wallets/` |
| `integration` | `contracts/integration/` |
| `subgraph` | `subgraph/` |
| `sdk` | `sdk/` |
| `packages` | `packages/` |
| `docs` | `docs/`, including published documentation |
| `repo` | Repository-wide configuration, release tooling and shared `deployments/` configuration |

When files support another module, choose the scope for the behavior changed
and explain the relationship. Review a series of scoped commits together.

## Commits

Use `type(scope): description` with an imperative description in English and
a first line of at most 72 characters. Examples:

```text
fix(web): keep the observation card centered
docs(docs): explain the contribution workflow
feat(app): add a finding filter
```

Supported types are `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`,
`build`, `ci`, `chore` and `revert`. Put `!` after the scope for a breaking
change and describe the migration in the body. Each commit covers one scope.

After cloning, configure the optional local message hook and template:

```sh
git config --local core.hooksPath .githooks
git config --local commit.template .gitmessage
```

The `commit-msg` hook checks the first-line type, scope, separator and length.
It does not inspect staged files or verify the meaning of the scope or
description. The hook applies when enabled locally. GitHub merge commits and
commits made without the hook can have different subjects.

## Website and editorial content

`frontend/web/src/redesign/pages/` contains the authored Home, About and
Vision pages. The public header and footer are shared in
`frontend/web/src/redesign/`, with public styles and scripts in
`frontend/web/src/site/assets/redesign/`. Blog and Donate use the shared
public shell. The App has its own navigation and React sources in
`frontend/app/`. The build assembles output in `frontend/web/dist/`.

Concept, Future and Community imagery is preserved under
`frontend/web/archive/legacy-pages/images/`; their current ideas are brought
together on Vision. Brand Kit and Data Tools sources are
under `frontend/web/archive/brand-kit/` and `frontend/web/archive/tools/`.
These directories are outside the website source tree and are not published
as pages. Preserve the existing redirects when changing retired URLs.
`qa/frozen-pages.test.mjs` checks the assembled site for archived routes.

Published blog articles are fetched from Sanity. The website build also
applies local editorial additions from
`frontend/web/cms/lib/local-article-improvements.mjs` to the fetched snapshot.
Those additions do not update Sanity. Review both sources and establish how
edits will reach the CMS before publication. `.migration/` and `dist/` are
generated output.

## Local checks

For the website, use the Node.js version in `frontend/web/package.json` and
Python with Pillow, then run:

```sh
cd frontend/web
npm ci
npm run build
npm run verify
```

The build fetches published Sanity content and requires network access. It
generates static output and does not deploy. `npm run verify` checks the
assembled site, metadata, article links, App hydration and frozen routes.
For browser interactions, `npm run qa:browser:public` starts the configured
QA server and requires Playwright and a supported browser. The separate
`npm run qa:browser` screenshot comparison requires its screenshot baseline.
See [local development](frontend/web/README-LOCAL.md) for setup.

For App changes, `npm run qa:react` in `frontend/web` provides relevant
coverage. `npm run qa:tools` tests the frozen tool-processing library without
publishing the tools. For Studio, Subgraph, SDK and Foundry projects, consult
their package scripts and applicable jobs in [CI](.github/workflows/ci.yml).
Include integration checks when affected.

Do not commit secrets, tokens, private keys, local environment files or
generated site output. Review image and third-party asset licenses before
adding assets.

## Continuous integration

The `CI` workflow runs on pushes to `staging`, pull requests including `staging` to `main`, and other configured events; it selects frontend, data-access, and contract checks from changed paths. The data-access job validates the public deployment template and builds and tests the Subgraph and SDK. It
also runs integration checks when a contract they depend on changes. Manual
runs check every component; the weekly scheduled run focuses on contracts.

Contract checks run in stages: formatting and unit/build checks, integration
tests, and then fuzz tests and invariants. Agora's upstream parameterized tests
do not consistently use a `testFuzz` prefix, so the first stage runs them once
and the fuzz stage runs the full Agora suite with more inputs. The scheduled
run increases fuzz and invariant settings. Agora formatting is not enforced
because its retained upstream files use a different format.

Configure the stable `CI result` check as required in branch protection. It
accepts intentionally skipped component jobs and fails if change detection or
an applicable job fails. Retire any required checks from the old standalone
frontend workflows when updating branch protection.

## Licensing

Code is distributed under the [MIT License](LICENSE). Original project images are subject to the separate [image license](IMAGE-LICENSE.md). Third-party dependencies and assets retain their own licenses.

## Versioning

Use [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).
Each commit scope has its own sequence of GitHub Releases. The project
(`repo`) also takes the largest change across all scopes in the batch.
For example, a new App feature and an SDK fix can produce `app/v0.1.0`,
`sdk/v0.0.1` and `repo/v0.1.0` together. A module release alone never
replaces the project badge. The badge starts at `00.00.00` before the
first project release and pads each part to at least two digits.
Tags and the manifest use ordinary numbers without leading zeros.

| Commit | Change | Example |
| --- | --- | --- |
| `!` after the scope or a `BREAKING CHANGE:` footer | Major for incompatible public behavior, ABI or API | 1.3.7 → 2.0.0 |
| `feat` | Minor for a compatible feature | 1.3.7 → 1.4.0 |
| `fix`, `perf`, `revert` | Patch for a compatible correction | 1.3.7 → 1.3.8 |

Other commit types have no effect unless marked as breaking. This policy
applies from 0.0.0, so the first major bump reaches 1.0.0. Mark a change
as breaking whenever existing consumers need to migrate. Never reuse a
published version. Keep scoped commits when merging into `main`.

## Automated releases

The Versions workflow reads non-merge commits on `main` since the `through`
commit in [the version manifest](.github/versions.json). It updates one
`changelog/versions` pull request with the proposed numbers, README and
changelog. Each affected module advances once. Review the changes and
merge after CI passes. Merging publishes the listed GitHub Releases at
the merge commit. Keep the manifest in release PRs only. Use the Versions
workflow on `main` to retry a failed run before merging further changes.
The changelog records the preparation date for automated releases.
Publishing uses the workflow token, so the release event does not start
a second changelog PR.

## Manual releases and changelog

For a manual GitHub Release use `<scope>/vMAJOR.MINOR.PATCH`, for example
`app/v1.2.0`. The [commit scopes](#commits) define valid prefixes.
Publish `repo/vMAJOR.MINOR.PATCH` for a project release.

Write the release description in English as one or more plain-text bullet points,
with each point on one line starting with `- `. Describe the changes relevant to
users; this text appears in the documentation. Drafts and prereleases do not
update the changelog. On publication, the workflow opens a pull request against
`main`; review and merge it after the required checks pass. The changelog is not
updated for ordinary commits. If a release is published with an invalid tag or
notes, correct the release and republish it to generate a new publication event;
rerunning the original workflow uses its original event data. Editing a release does not update an existing
entry automatically. Resolve conflicts between simultaneous changelog pull
requests before merging.

Both release workflows open PRs. The repository secret `CHANGELOG_PR_TOKEN` must contain a fine-grained personal
access token with repository Contents and Pull
requests read/write permissions. The identity must be allowed to create pull
requests, and repository Actions settings must allow it. Use an identity whose
pull requests trigger the required CI; the default `GITHUB_TOKEN` cannot do so.
