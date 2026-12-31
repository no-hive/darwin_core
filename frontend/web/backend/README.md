# Server API

This optional REST API and PostgreSQL search index are separate from the website
Worker, the GraphQL Subgraph and the read-only SDK. The App uses its browser
repository. A server integration must supply a reviewed authenticated identity
adapter before exposing `handleApi`; request headers alone are not authentication.

Run `npm run api:check`, `npm run api:build` and `npm run qa:api` from
`frontend/web/` for offline checks. They do not connect to a database.

`backend/schema.sql` defines the complete initial v1 database in one atomic
statement. It requires UTF8 and an empty `dwc` namespace. `npm run api:initialize`
prints a plan without connecting. To initialize a selected Neon database, set
server-only `DWC_SCHEMA_DATABASE_URL` and run `npm run api:initialize -- --apply`.
An existing schema is rejected; no tables or data are replaced. Initialization
is never run by the website build or deployment.

Use separate least-privilege runtime and indexing roles. Grant only the API
functions with `node backend/scripts/grant-runtime.mjs --apply` after reviewing
its plan and setting `DWC_RUNTIME_DB_ROLE`. Keep operator credentials out of the
browser and deployed website. The REST `finding.*` commands and GraphQL observation
entities are separate APIs; neither implicitly writes to the other.
