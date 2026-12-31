# Darwin Core SDK 1.0.0

Experimental read-only ESM client for one matching DarwinCoreProtocol Subgraph.
Use Node 24. No package publication or public endpoint is bundled.

Run `npm ci` and `npm test` here. Tests cover transport, normalization, pagination,
deployment manifests, schema compatibility and TypeScript documentation examples.
The GraphQL query fixture covers the supported client surface, not every Graph Node
operator. `npm run schema:live` validates a real introspection-enabled endpoint.

Copy `.env.example` to `.env`, supply your index settings, and run
`node --env-file=.env example.mjs` against a populated index. Keep credentials on
the server. `npm run smoke` uses already exported environment variables.

Build first, then consume with `npm install /absolute/path/to/sdk`, or run `npm pack`
and install the resulting local archive. The package remains private. The prepack
step runs tests. See [SDK guide](../docs/sdk.mdx) and [API Reference](../docs/api-reference.mdx).

Schema 1.0.0 records eventType and actor. Cancellation actor is null because its
event does not emit it. Single reads return `{data, meta}`; lists return
`{data, nextCursor, meta}`. Pin related reads to the same block hash for
reproducible exports. Reorg and finality checks remain separate.

The public `deployment-config.mjs` validator is shared with the Subgraph configurator.
Use `configFromDeployment` for SDK settings and add private headers separately.
