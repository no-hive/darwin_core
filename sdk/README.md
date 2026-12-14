# Darwin Core Protocol SDK

Architecture scaffold only. There is no implemented client, published package, verified package name, endpoint, or installation command yet. The planned TypeScript SDK will read the main DarwinCoreProtocol contract's indexed scientific records by sending GraphQL requests directly to a consumer-selected Subgraph endpoint. Raw GraphQL remains an equally supported alternative.

The MVP is strictly read-only: no writes, wallet connections, signing, transaction preparation, RPC/IPFS clients, DAO or auxiliary contract integrations. The SDK runs in the consumer's application and does not require a Darwin Core server. It does depend on the selected Graph endpoint; Studio is managed test infrastructure, not a guarantee of decentralized or permanent availability.

## Planned surface

- `getFinding`, `getFindings`, `getVersions`, `getVersion`, and `getStatus` read from the Subgraph; `getCitation` formats an already retrieved version locally.
- Consumers provide an endpoint and public chain/contract context. Never hardcode credentials or log URLs containing them. Secrets belong on the consumer's server, not in browser configuration.
- IDs include chain, contract, owner, and ticker; version IDs include transaction hash and log index. Exact formats remain experimental until verified against a deployment.
- Keep large integers as strings. Normalize confirmed coordinate and time units in one place; retain raw numeric categories and distinguish observation time from indexing timestamps.
- Use typed GraphQL variables, cursor pagination, explicit errors and configurable timeouts. Do not treat transport, GraphQL, or indexing failures as missing data.

## Implementation order

First deploy and validate the Subgraph against the actual main contract. Then pin TypeScript and a test runner, implement the files in `src/`, add unit tests and a real endpoint smoke test, and document a first query. Add package configuration only once the build and package name are decided. The 0.x interface will be experimental and breaking changes must be documented.
