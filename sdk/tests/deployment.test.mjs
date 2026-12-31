import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDeployment, configFromDeployment } from "../dist/index.js";
const fixture = {
  chainId: "31337",
  network: "anvil",
  contractAddress: "0x" + "a".repeat(40),
  startBlock: 1,
  contractVersion: "unreleased",
  schemaVersion: "1.0.0",
  subgraphVersion: "1.0.0",
  subgraphEndpoint: "http://127.0.0.1:8000/subgraphs/name/darwin-core/local",
};
test("SDK and indexer share deployment version/identity validation", () => {
  assert.equal(validateDeployment(fixture).startBlock, 1);
  assert.equal(configFromDeployment(fixture).chainId, "31337");
  for (const override of [
    { chainId: "01" },
    { chainId: "9".repeat(79) },
    { startBlock: -1 },
    { schemaVersion: "2.0.0" },
    { subgraphVersion: "2.0.0" },
    { contractAddress: "0x" + "0".repeat(40) },
    { subgraphEndpoint: "https://private:secret@example.test/" },
    { subgraphEndpoint: "https://example.test/?key=secret" },
  ])
    assert.throws(() => configFromDeployment({ ...fixture, ...override }), {
      code: "INVALID_INPUT",
    });
});
