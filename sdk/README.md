# Darwin Core SDK 0.2.0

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

Schema 0.2.0 adds eventType and actor. Reindex the matching registry deployment from
its actual start block before switching clients. Existing contract ABI and canonical
observation IDs are unchanged. Cancellation actor is null; its event does not emit it.

Existing getFinding/getVersion return shapes remain available. Lists now retain meta,
and getFindingWithMeta/getVersionWithMeta retain per-read index metadata. Pin all pages
to the same block hash for reproducible exports. Reorg/finality checks remain separate.

The public `deployment-config.mjs` validator is shared with the Subgraph configurator.
Use `configFromDeployment` for SDK settings and add private headers separately.
