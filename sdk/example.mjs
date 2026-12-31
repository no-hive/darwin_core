import assert from "node:assert/strict";
import { DarwinCore } from "./dist/index.js";

const endpoint = process.env.DARWIN_GRAPH_URL;
const client = new DarwinCore({
  endpoint,
  chainId: process.env.DARWIN_CHAIN_ID,
  contractAddress: process.env.DARWIN_CONTRACT_ADDRESS,
  expectedDeployment: process.env.DARWIN_GRAPH_DEPLOYMENT || undefined,
  headers: process.env.DARWIN_GRAPH_HEADERS_JSON ? JSON.parse(process.env.DARWIN_GRAPH_HEADERS_JSON) : undefined,
});
async function smoke() {
  const status = await client.getStatus();
  assert.equal(status.hasIndexingErrors, false);
  assert.ok(status.block.hash, "Expected an indexed block hash");
  const block = {hash: status.block.hash};
  const { data, nextCursor } = await client.getFindings({ limit: 1, block });
  assert.ok(data.length, "Expected a populated test deployment");
  if (nextCursor) await client.getFindings({ limit: 1, cursor: nextCursor, block });
  const { id, author } = data[0];
  const {data:current} = await client.getFinding(id, {block});
  assert.ok(current);
  const filtered = await client.getFindings({ author, block });
  assert.ok(filtered.data.some((row) => row.id === id));
  const history = await client.getVersions(id, {block});
  assert.ok(history.data.length);
  const {data:snapshot} = await client.getVersion(current.latestVersion.id, {block});
  assert.ok(snapshot);
  const query = `query Read($id: ID!, $block: Block_height) {
 findingVersion(id:$id, block:$block) { id name transactionHash blockHash journalEnabled journalId observedAt verified version }
 }`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { ...(process.env.DARWIN_GRAPH_HEADERS_JSON ? JSON.parse(process.env.DARWIN_GRAPH_HEADERS_JSON) : {}), "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { id: snapshot.id, block } }),
    signal: AbortSignal.timeout(10000),
  });
  assert.ok(response.ok);
  const result = await response.json();
  assert.ok(!result.errors?.length);
  for (const key of [
    "id",
    "name",
    "transactionHash",
    "blockHash",
    "journalEnabled",
    "journalId",
    "observedAt",
    "verified",
    "version",
  ]) {
    assert.equal(result.data.findingVersion[key], snapshot[key]);
  }
  console.log(status, client.getCitation(snapshot), snapshot.blockHash);
}
smoke().catch((error) => {
  console.error(
    "Smoke check failed",
    error.code ?? "Check endpoint and indexed data",
  );
  process.exitCode = 1;
});
