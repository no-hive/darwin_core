import { readFileSync, writeFileSync } from "node:fs";
import { validateDeployment } from "../sdk/deployment-config.mjs";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { network, chainId, contractAddress, startBlock } = validateDeployment(
  read(process.argv[2] ?? "anvil.json"),
);

const abi = read("abis/DarwinCoreProtocol.json");
const handlers = [
  "RecordUpdated",
  "RecordVerified",
  "VerificationCancelled",
].map((name) => {
  const event = abi.find(
    (entry) => entry.type === "event" && entry.name === name,
  );
  if (!event || !Array.isArray(event.inputs))
    throw Error("Missing indexed event: " + name);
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
