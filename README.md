<img width="1600" height="400" alt="Darwin Core Protocol" src=".github/assets/readme-banner.svg" />

# Darwin Core Protocol

[![First commit](https://img.shields.io/badge/first%20commit-Nov%202026-3b654b?style=flat)](https://github.com/no-hive/darwin_core/commit/0b32f50190f62d41ff52ce793ec9e4fae9daf7cd)
[![Last commit](https://img.shields.io/github/last-commit/no-hive/darwin_core/main?style=flat&color=3b654b)](https://github.com/no-hive/darwin_core/commits/main/)
[![Latest version](https://img.shields.io/badge/latest%20version-00.00.00-3b654b?style=flat)](https://github.com/no-hive/darwin_core/releases)

[![Build](https://img.shields.io/github/actions/workflow/status/no-hive/darwin_core/ci.yml?branch=main&label=build&style=flat&color=3b654b)](https://github.com/no-hive/darwin_core/actions/workflows/ci.yml?query=branch%3Amain)
[![Tests - coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fno-hive%2Fdarwin_core%2Fcoverage-report%2Fcoverage%2Fproject.json&style=flat)](https://github.com/no-hive/darwin_core/actions/workflows/coverage.yml?query=branch%3Amain)

Darwin Core is a monorepo for the Darwin Core Protocol website, application,
tools, content studio, and smart-contract modules.

The [project version](CONTRIBUTING.md#versioning) tracks the whole repository. Each module also has its own release history.

Builds and checks depend on the paths changed. The coverage badge shows the
last successful measurement on `main` across Contracts, App, Web, Tools,
Studio, SDK and Subgraph. It divides the total number of covered lines by
the total number of executable lines in those modules.
[Coverage runs](https://github.com/no-hive/darwin_core/actions/workflows/coverage.yml?query=branch%3Amain)
show the breakdown by module.

Development takes place on `staging`; reviewed changes reach `main` through a pull request. See [Contributing](CONTRIBUTING.md) for the branch and release workflow.

## Repository structure

### Frontend

Public interfaces and content management live in [`frontend/`](frontend/).

- [`web/`](frontend/web/) — the public website, blog, and static delivery build.
- [`app/`](frontend/app/) — the interactive React application.
- [`tools/`](frontend/tools/) — browser-based data tools.
- [`studio/`](frontend/studio/) — Sanity Studio for content management.

### Smart contracts

Independent Foundry projects live in [`contracts/`](contracts/).

- [`main-protocol/`](contracts/main-protocol/) — the Darwin Core Protocol contract for standalone observations and DAO journals with executor verification.
- [`score-as-a-service/`](contracts/score-as-a-service/) — DAO executors, scores, recognition and historical snapshots.
- [`darwin-score-module/`](contracts/darwin-score-module/) — optional scoring for new journal records.
- [`agora-governor-fork/`](contracts/agora-governor-fork/) — the Agora Governor core and its dependencies for DAO proposals, voting, and timelock execution.
- [`wallets/`](contracts/wallets/) — named accounts with two-step controller changes.
- [`integration/`](contracts/integration/) — local group creation, Governor voting and timelock execution.

### Read-only data access

- [`subgraph/`](subgraph/) — main-contract indexing and GraphQL API.
- [`sdk/`](sdk/) — read-only TypeScript client for the Subgraph.
- [`deployments/`](deployments/) — public configuration templates for test deployments.

Use a matching Subgraph deployment to run the [read-only examples](docs/subgraph.mdx). No public endpoint is bundled.

### Documentation

- [`docs/`](docs/) — project documentation.

### Shared packages

- [`packages/`](packages/) — a place for shared packages used across the repository.

`frontend/` and `contracts/` are organizational groups for navigation. They do
not define commit boundaries. Each commit uses the scope of the concrete module
it changes; see [Contributing](CONTRIBUTING.md) for the available scopes.

Source code is available under the [MIT License](LICENSE). Original project
images are available under the [image license](IMAGE-LICENSE.md).

## Project map

![Darwin Core Protocol architecture](.github/assets/darwin-core-map-v3.png)
