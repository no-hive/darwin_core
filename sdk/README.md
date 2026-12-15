# Darwin Core SDK 0.1.0

This experimental ESM client reads one DarwinCoreProtocol Subgraph with native fetch. Use Node 24 for development. No package publication or public endpoint is assumed.

From this directory run `npm ci` and `npm test` to build declarations and run offline tests. Copy .env.example to .env and enter your endpoint, decimal chain ID and lowercase main contract address. Keep secret URLs on the server.

Save the following as first.mjs in this directory and run `node --env-file=.env first.mjs`:

```js
import { DarwinCore } from "./dist/index.js"

const client = new DarwinCore({
  endpoint: process.env.DARWIN_GRAPH_URL,
  chainId: process.env.DARWIN_CHAIN_ID,
  contractAddress: process.env.DARWIN_CONTRACT_ADDRESS
})
const page = await client.getFindings({ name: "Bombus", limit: 10 })
console.log(page.data.map(row => row.id))
```

Run `node --env-file=.env example.mjs` for a check against a populated deployment, or `npm run smoke` with exported variables. It checks status, filters, history, and a snapshot against raw GraphQL and prints a citation. For local consumption run `npm install /absolute/path/to/sdk` in the consuming application after building, then import from `darwin-core-sdk`.

See [the SDK guide](../docs/typescript-sdk.mdx) for the API, units and failure modes. The 0.x interface can change.

Run `npm pack` to create a local archive; the prepack step builds and tests it. Install the resulting `.tgz` in a consumer with `npm install /absolute/path/to/darwin-core-sdk-0.1.0.tgz`. The package remains private until its npm name and ownership are confirmed.

Use `journalEnabled` on both findings and versions to distinguish standalone records (false, zero ID) from DAO submissions (true). The ID alone cannot distinguish the modes. Submission does not imply verification. Filter with `client.getFindings({ journalEnabled: false })`. Use a matching reindexed Subgraph. Coordinates use WGS 84 (EPSG:4326). `observedAt` is a decimal string of Unix seconds UTC, from zero through the creation block timestamp inclusive. Older deployments need their own ABI and time conventions. The SDK converts E6 to degrees.
