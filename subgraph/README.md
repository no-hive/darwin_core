# Darwin Core GraphQL API 0.1.0

The Subgraph indexes one DarwinCoreProtocol deployment. Graph Node supplies the read-only GraphQL endpoint. No hosted endpoint is bundled.

Use Node 24 and run from this directory:

```sh
npm ci
npm run configure
npm run build
npm test
```

The checked-in manifest reproduces a local Anvil deployment (chain 31337, first contract created by the default first account at block 1). It does not start a node. Tests require a Matchstick 0.6.0 supported platform. On other systems run the compatible Matchstick binary after codegen.

For another deployment, verify the ABI against its source revision (see abis/README.md), copy the public template in deployments/ and fill in the actual values. Run `npm run configure -- ../deployments/<file>.json`, rebuild and test. Use the matching Graph network name and deployment block. Authenticate locally through Studio and run `npx graph deploy <slug>`. Keep keys out of the repository. Wait for sync and compare the three event snapshots to receipts before sharing an endpoint. Reindex from deployment after incompatible changes.

RecordUpdated creates version 1. RecordVerified and VerificationCancelled preserve all observation fields and append snapshots. A missing creation or journal mismatch stops indexing. Graph Node handles reorgs. See [the query guide](../docs/graphql-api.mdx) for queries and limitations.
