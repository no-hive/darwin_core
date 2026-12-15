import assert from "node:assert/strict";
import { DarwinCore } from "./dist/index.js";

const endpoint = process.env.DARWIN_GRAPH_URL;
const client = new DarwinCore({
  endpoint,
  chainId: process.env.DARWIN_CHAIN_ID,
  contractAddress: process.env.DARWIN_CONTRACT_ADDRESS,
});
async function smoke() {
  const status = await client.getStatus();
  assert.equal(status.hasIndexingErrors, false);
  const { data, nextCursor } = await client.getFindings({ limit: 1 });
  assert.ok(data.length, "Expected a populated test deployment");
  if (nextCursor) await client.getFindings({ limit: 1, cursor: nextCursor });
  const { id, author } = data[0];
  const current = await client.getFinding(id);
  assert.ok(current);
  const filtered = await client.getFindings({ author });
  assert.ok(filtered.data.some((row) => row.id === id));
  const history = await client.getVersions(id);
  assert.ok(history.data.length);
  const snapshot = await client.getVersion(current.latestVersion.id);
  assert.ok(snapshot);
  const query = `query Read($id: ID!) {
 findingVersion(id:$id) { id name transactionHash blockHash journalEnabled journalId observedAt verified version }
 }`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { id: snapshot.id } }),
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
