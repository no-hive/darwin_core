import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { network, chainId, contractAddress, startBlock } = read(
  process.argv[2] ?? "anvil.json",
);
const decimal = /^(0|[1-9][0-9]*)$/;
if (
  typeof network !== "string" ||
  !/^[a-z0-9][a-z0-9-]*$/.test(network) ||
  typeof chainId !== "string" ||
  !decimal.test(chainId) ||
  typeof contractAddress !== "string" ||
  !/^0x[0-9a-fA-F]{40}$/.test(contractAddress) ||
  !decimal.test(String(startBlock)) ||
  !Number.isSafeInteger(Number(startBlock))
) {
  throw new Error("Invalid deployment configuration");
}

const abi = read("abis/DarwinCoreProtocol.json");
const handlers = [
  "RecordUpdated",
  "RecordVerified",
  "VerificationCancelled",
].map((name) => {
  const event = abi.find(
    (entry) => entry.type === "event" && entry.name === name,
  );
  const args = event.inputs.map(
    (input) => (input.indexed ? "indexed " : "") + input.type,
  );
  return `        - event: ${name}(${args.join(",")})
          handler: handle${name}`;
});

writeFileSync(
  "subgraph.yaml",
  `specVersion: 1.0.0
schema:
  file: ./schema.graphql
dataSources:
  - kind: ethereum/contract
    name: DarwinCoreProtocol
    network: "${network}"
    context:
      chainId:
        type: String
        data: "${chainId}"
    source:
      address: "${contractAddress.toLowerCase()}"
      abi: DarwinCoreProtocol
      startBlock: ${startBlock}
    mapping:
      kind: ethereum/events
      apiVersion: 0.0.9
      language: wasm/assemblyscript
      entities: [Finding, FindingVersion]
      abis:
        - name: DarwinCoreProtocol
          file: ./abis/DarwinCoreProtocol.json
      eventHandlers:
${handlers.join("\n")}
      file: ./src/mapping.ts
`,
);
