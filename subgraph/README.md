# Darwin Core GraphQL API 0.2.0

The Subgraph indexes one DarwinCoreProtocol deployment. Graph Node supplies the read-only GraphQL endpoint. No hosted endpoint is bundled.

Use Node 24 and run from this directory:

```sh
npm ci
npm run configure
npm run build
npm test
```

Check the indexed events against the current contract with Foundry 1.10.1:

```sh
(cd ../contracts/main-protocol && forge inspect DarwinCoreProtocol abi --json) | node check-abi.mjs
```

For an older deployment use the ABI from its actual source revision, not automatically the latest ABI.

The checked-in Anvil manifest is a build fixture only. Deploy Score Storage before the [registry](../contracts/main-protocol/README.md) and configure the actual registry address and deployment block from the receipt. It does not start a node. Tests require a Matchstick 0.6.0 supported platform. On other systems run the compatible Matchstick binary after codegen.

For another deployment, verify the ABI against its source revision (see abis/README.md), copy the public template in deployments/ and fill in the actual values. Run `npm run configure -- ../deployments/<file>.json`, rebuild and test. Use the matching Graph network name and deployment block. Authenticate locally through Studio and run `npx graph deploy <slug>`. Keep keys out of the repository. Wait for sync and compare the three event snapshots to receipts before sharing an endpoint. Reindex from deployment after incompatible changes.

RecordUpdated creates version 1. RecordVerified and VerificationCancelled preserve all observation fields and append snapshots. A missing creation or journal mismatch stops indexing. Graph Node handles reorgs. See [the query guide](../docs/graphql.mdx) for queries and limitations.

Use `journalEnabled` on both findings and versions to distinguish standalone records (false, zero ID) from DAO submissions (true). The ID alone cannot distinguish the modes. Submission does not imply verification. Coordinates use WGS 84 (EPSG:4326). `observedAt` is a decimal string of Unix seconds UTC, from zero through the creation block timestamp inclusive. Older deployments need their own ABI and time conventions. Latitude and longitude are E6 integers. The creation signature changed. Rebuild the index from the matching registry deployment block before switching SDK clients.

Schema 0.2.0 adds `ObservationEvent` and snapshot `actor`. Creation records the
owner, verification records the emitted verifier, and cancellation leaves actor
null because its event does not include the executor. Do not infer it from
transaction.from. A matching registry reindex is required; the contract ABI is unchanged.

Deployment config is validated by `../sdk/deployment-config.mjs` (no SDK build or
dependencies needed). Include contractVersion (or `unreleased`), schemaVersion
and subgraphVersion. The committed Anvil values are a build fixture only.
SDK queries and docs are checked against `query-contract.graphql` plus entity
definitions. That fixture is not complete live introspection; use the SDK live
schema check before sharing a real endpoint.
