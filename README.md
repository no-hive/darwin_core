<img width="1600" height="400" alt="Darwin_Core_GitHub_Header" src=".github/assets/readme-header.png" />

# Darwin Core Protocol

Darwin Core is a monorepo for the Darwin Core Protocol website, application,
tools, content studio, and smart-contract modules.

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

- [`main-protocol/`](contracts/main-protocol/) — the Darwin Core Protocol contract for observation records, journals, and verification.
- [`score-as-a-service/`](contracts/score-as-a-service/) — the planned shared storage for DAO scores, recognition, and historical snapshots; currently a contract outline.
- [`darwin-score-module/`](contracts/darwin-score-module/) — the planned connection between Darwin Core activity and DAO score rules; currently a contract outline.
- [`agora-governor-fork/`](contracts/agora-governor-fork/) — the Agora Governor core and its dependencies for DAO proposals, voting, and timelock execution.
- [`integration/`](contracts/integration/) — planned cross-contract test scenarios and local deployment; currently placeholders.

### Read-only data access (planned)

- [`subgraph/`](subgraph/) — planned main-contract indexing and GraphQL API.
- [`sdk/`](sdk/) — planned read-only TypeScript client for the Subgraph.
- [`deployments/`](deployments/) — public configuration templates for test deployments.

These directories are architecture scaffolds; there is no deployed API or usable SDK yet.

### Documentation

- [`docs/`](docs/) — project documentation.

### Shared packages

- [`packages/`](packages/) — a place for shared packages used across the repository.

`frontend/` and `contracts/` are organizational groups for navigation. They do
not define commit boundaries. Each commit uses the scope of the concrete module
it changes; see [Contributing](CONTRIBUTING.md) for the available scopes.

Source code is available under the [MIT License](LICENSE). Original project
images are available under the [image license](IMAGE-LICENSE.md).
