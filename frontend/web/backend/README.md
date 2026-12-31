# Retained server-mode prototype

This REST API, Neon migrations and background indexer target the former Sites
dispatch identity boundary. They are not part of the current Cloudflare Worker,
GraphQL Subgraph or read-only SDK. The App currently uses its browser repository.

Status: maintained as an isolated prototype; no deployment or migration is enabled
by a website build. Do not expose `handleApi` publicly while trusting the old
`oai-authenticated-user-*` headers. A future integration needs a reviewed identity
adapter, runtime configuration and database permission tests first.

From `frontend/web`, run `npm run api:check`, `npm run api:build` and
`npm run qa:api`. These are offline source/type/transport checks, not proof that
PostgreSQL migrations have run or work on a live database. Migration scripts
default to a plan; `--apply` is a separate operator action.

The existing DTOs retain their `finding.*` command names for compatibility with
the prototype schema. They do not define the GraphQL/SDK observation model.
