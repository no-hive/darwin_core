import { readFileSync, readdirSync } from "node:fs";
import {
  validateDeployment,
  SCHEMA_VERSION,
} from "../sdk/deployment-config.mjs";
const read = (file) =>
  JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"));
validateDeployment(read("subgraph/anvil.json"));
for (const name of readdirSync(new URL("../deployments/", import.meta.url))) {
  if (!name.endsWith(".json")) continue;
  const manifest = read("deployments/" + name);
  if (name.endsWith(".example.json")) {
    for (const key of [
      "chainId",
      "network",
      "contractAddress",
      "startBlock",
      "contractVersion",
      "schemaVersion",
      "subgraphVersion",
    ])
      if (!(key in manifest)) throw Error("Deployment template missing " + key);
    if (
      manifest.schemaVersion !== SCHEMA_VERSION ||
      manifest.subgraphVersion !== SCHEMA_VERSION
    )
      throw Error("Outdated template schema");
  } else validateDeployment(manifest);
}
for (const pkg of ["sdk", "subgraph"])
  if (read(pkg + "/package.json").version !== SCHEMA_VERSION)
    throw Error("Source package and schema versions disagree: " + pkg);
console.log("Deployment manifests and SDK/Subgraph schema versions agree.");
