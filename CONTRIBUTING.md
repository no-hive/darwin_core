# Contributing

Use English for code, comments, documentation, and commit messages.

## Branches and delivery

Use `staging` for ongoing development and keep each commit scoped as described below. Review changes locally or in a preview deployment when one is configured. When the changes on `staging` are ready for release, open a pull request from `staging` to `main`, wait for the applicable CI checks, and merge it. `main` is the production branch.

After merging, bring `main` back into `staging` so that its merge commit and any changes made directly to `main` are included before the next release. For long-running or experimental work that should not be released with the rest of `staging`, use a separate branch and merge it into `staging` when ready. Cloudflare preview and production deployments depend on the project's external configuration; the repository CI does not deploy the site.

## Commits

Use the format `type(scope): description`, with an imperative description and a first line no longer than 72 characters. For example: `fix(app): correct article preview`.

Supported types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, and `revert`. Use `!` after the scope for breaking changes and explain them in the commit body.

Each commit covers one scope: `web`, `app`, `tools`, `studio`, `score-as-a-service`, `main-protocol`, `agora-governor-fork`, `darwin-score-module`, `wallets`, `integration`, `packages`, `subgraph`, `sdk`, `docs`, or `repo` for repository-wide configuration. Use `repo` for shared deployment configuration in `deployments/`. Split work touching multiple scopes into separate commits. Review the staged changes to verify the scope: the message hook validates the format, not the meaning of the changes.

Enable the local commit hook and template after cloning:

```sh
git config --local core.hooksPath .githooks
git config --local commit.template .gitmessage
```

## Development

See [local development](frontend/web/README-LOCAL.md) for the site build. Published blog articles are managed in Sanity, not in the repository.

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
