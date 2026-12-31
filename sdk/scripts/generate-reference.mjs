import { readFileSync, writeFileSync } from "node:fs";
import { parse, print } from "graphql";
const root = new URL("../../", import.meta.url);
export function renderReference() {
  const entities = parse(
    readFileSync(new URL("subgraph/schema.graphql", root), "utf8"),
  );
  const contract = parse(
    readFileSync(new URL("subgraph/query-contract.graphql", root), "utf8"),
  );
  let out = `---
title: "API Reference"
description: "Supported GraphQL queries, entity fields, filters and index metadata for schema 0.2.0."
---

This reference describes the supported read-only GraphQL surface for Subgraph schema **0.2.0**.
It is generated from the stored entity schema and a reviewed query contract. It is not a full
Graph Node introspection export. Additional generated filters depend on the deployed Graph Node;
check that endpoint's schema before relying on them. See [GraphQL guide](/graphql) for setup
and runnable examples, or [SDK](/sdk) for typed reads. No public endpoint is bundled.

## Queries

Send HTTP POST with Content-Type application/json and an object containing query and variables.
All queries support an optional block argument. Use the same block hash for related pages.
Single-object queries return null when absent from that indexed state. Lists return empty arrays.

`;
  const roots = contract.definitions.find((d) => d.name?.value === "Query");
  out += "| Query | Arguments | Result |\n| --- | --- | --- |\n";
  for (const f of roots.fields)
    out += `| ${f.name.value} | ${(f.arguments ?? []).map((a) => a.name.value + ": " + print(a.type)).join(", ")} | ${print(f.type)} |\n`;
  out +=
    "\nGraphQL list defaults are 100 rows in this supported contract. SDK pages instead default to 20 and allow 1–100, using one extra row internally. Raw server limits are operator-controlled.\n";
  for (const def of entities.definitions) {
    if (def.kind === "EnumTypeDefinition") {
      out +=
        `\n## ${def.name.value}\n\n` +
        def.values.map((v) => "`" + v.name.value + "`").join(", ") +
        ".\n";
      continue;
    }
    if (def.kind !== "ObjectTypeDefinition") continue;
    out += `\n## ${def.name.value}\n\n| Field | GraphQL type | Meaning |\n| --- | --- | --- |\n`;
    for (const f of def.fields)
      out += `| ${f.name.value} | ${print(f.type)} | ${f.description?.value ?? ""} |\n`;
  }
  for (const def of contract.definitions.filter(
    (d) =>
      d.kind === "InputObjectTypeDefinition" ||
      d.name?.value === "_Meta_" ||
      d.name?.value === "_Block_",
  )) {
    out += `\n## ${def.name.value}\n\n| Field | Type |\n| --- | --- |\n`;
    for (const f of def.fields)
      out += `| ${f.name.value} | ${print(f.type)} |\n`;
  }
  return (
    out +
    `
## IDs, units and verification provenance

An observation ID is dc:chainId:contractAddress:author:ticker. A version appends
:transactionHash:logIndex. Hex is lowercase with a 0x prefix; decimals have no leading zeros.
Graph BigInt values remain strings. The SDK converts E6 coordinates to degrees and event block
times to RFC 3339 UTC; observedAt stays a decimal string.

Creation has eventType CREATED and actor equal to the observer. Verification has VERIFIED and
the emitted executor address. Cancellation has VERIFICATION_CANCELLED and actor **null**:
the current contract does not emit its executor, and transaction.from may be a different caller.

## Errors and compatibility

GraphQL can return errors with HTTP 200 and partial data. Reject partial results and unhealthy
indexes. HTTP authentication, throttling and limits depend on the endpoint operator.
The SDK exposes stable error codes; see [SDK values and errors](/sdk#values-and-errors).

SDK 0.2.0 requires schema/Subgraph 0.2.0 and a reindex from the matching registry deployment block.
Older indexes lack eventType and actor. Existing contract events and observation IDs are unchanged.
Immutable snapshots describe indexed chain history; a reorganization can remove them.
Neither indexing status nor a version ID establishes scientific validation or chain finality.
`
  );
}
if (import.meta.main)
  writeFileSync(new URL("docs/api-reference.mdx", root), renderReference());
