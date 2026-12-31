# Public deployment configuration

No deployment is configured yet. For each main DarwinCoreProtocol test deployment, record its chain ID, Graph network name, contract address, start block, contract/schema/Subgraph versions and, if available, a public endpoint without secrets. Keep the ABI and configuration tied to the exact deployment and reindex when required. Never commit Graph deployment keys or secret query credentials; no auxiliary contract addresses belong here.

Schema/Subgraph source version is 0.2.0. `sdk/deployment-config.mjs` validates real
manifests, normalizes addresses and checks version compatibility. The testnet
template deliberately retains placeholders and is not a deployable configuration.
Use `subgraph/anvil.json` only as a valid build fixture. For real manifests supply
the actual receipt start block, source contract version (or `unreleased`) and index
versions. Optional subgraphDeployment must be the operator-confirmed `_meta.deployment`.
Public endpoint URLs must contain no userinfo, query credentials or fragment.
