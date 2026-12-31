import { readFileSync } from "node:fs";
import { buildASTSchema, parse, validate, Kind, print } from "graphql";
import * as queries from "../dist/queries.js";
const root = new URL("../../", import.meta.url);
export function contractSchema() {
  const entities = parse(
    readFileSync(new URL("subgraph/schema.graphql", root), "utf8"),
  );
  // Entity/derivedFrom are indexer directives, not query-server SDL directives.
  for (const def of entities.definitions) {
    if ("directives" in def) def.directives = [];
    for (const field of def.fields ?? []) field.directives = [];
  }
  const base = parse(
    readFileSync(new URL("subgraph/query-contract.graphql", root), "utf8"),
  );
  return buildASTSchema({
    kind: Kind.DOCUMENT,
    definitions: [...base.definitions, ...entities.definitions],
  });
}
export function operations() {
  const result = Object.entries(queries).map(([name, source]) => ({
    name: "SDK " + name,
    source,
  }));
  for (const file of ["graphql.mdx", "api-reference.mdx"]) {
    const text = readFileSync(new URL("docs/" + file, root), "utf8");
    let count = 0;
    for (const [, source] of text.matchAll(/```graphql\s*\n([\s\S]*?)```/g))
      result.push({ name: file + " example " + ++count, source });
  }
  return result;
}
export function validateOperations(schema) {
  for (const { name, source } of operations()) {
    const errors = validate(schema, parse(source));
    if (errors.length)
      throw Error(name + ": " + errors.map((e) => e.message).join("; "));
  }
}
export { print };
