# Darwin Core Protocol Subgraph

Architecture scaffold only: no schema, mapping, ABI, deployment, endpoint, or build tooling is implemented yet. The Graph will index **only** the main `DarwinCoreProtocol` contract and expose its derived data through a read-only GraphQL API. Consumers may query that endpoint directly; no Darwin Core-operated API server is planned.

The intended flow is contract events → Subgraph (`Finding` and `FindingVersion`) → GraphQL → SDK or any GraphQL client. The blockchain remains the source of truth. No DAO or auxiliary contract data sources, joins, ABI imports, writes, or mutations belong in this MVP.

## Before implementation

1. Review `contracts/main-protocol/src/DarwinCoreProtocol.sol` and generate the ABI from the exact contract version to be deployed. Never use an ABI copied from a different deployment.
2. Choose a supported test network and deploy the main contract. Record the public chain ID, Graph network, contract address, deployment block, and versions in `deployments/` without credentials.
3. Pin compatible Graph CLI, graph-ts, and mapping-test dependencies and generate the manifest and event types from that ABI. The comment-only files here deliberately are not a deployable Subgraph.
4. Implement and test mapping, deploy to Subgraph Studio, synchronize, and verify direct queries against actual transaction logs before documenting an endpoint.

## Current contract facts and open decisions

In the current source, `updateRecord` **creates** a record with an incremented per-owner ticker; it does not update an existing record. `RecordUpdated` contains the initial snapshot, including the non-indexed name and indexed journal ID. `RecordVerified` and `VerificationCancelled` change verification separately and contain partial data, so a mapping must reconstruct snapshots from prior state and handle these events in order. There is currently no general record update or deletion function. Recheck all of this against the deployed version before implementation.

The proposed canonical ID is `dc:<chainId>:<contractAddress>:<owner>:<ticker>`, with decimal numeric components and lowercase addresses. A version ID appends transaction hash and log index. These formats and snapshot semantics are experimental; define the behavior for each relevant event before publishing. Graph Node handles reorganization rollbacks. Do not reconstruct historical state from current contract calls.

Schema and query examples must document filters, cursor pagination, provenance, indexing status, and the distinction between absent data and query/indexing errors. Testnet indexing and finality are not guaranteed.
