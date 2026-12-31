import { getIntrospectionQuery, buildClientSchema } from "graphql";
import { validateOperations } from "./schema.mjs";
// Operator-only check: no endpoint, credential or upstream error text is logged.
try {
  const endpoint = process.env.DARWIN_GRAPH_URL;
  if (!endpoint) throw Error();
  const headers = new Headers(
    process.env.DARWIN_GRAPH_HEADERS_JSON
      ? JSON.parse(process.env.DARWIN_GRAPH_HEADERS_JSON)
      : {},
  );
  headers.set("Content-Type", "application/json");
  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ query: getIntrospectionQuery() }),
  });
  if (!response.ok) throw Error();
  const body = await response.json();
  if (body.errors?.length || !body.data) throw Error();
  validateOperations(buildClientSchema(body.data));
  console.log(
    "Deployed GraphQL schema accepts all SDK operations and documentation examples.",
  );
} catch {
  console.error(
    "Live schema validation failed. Check endpoint authentication, introspection support and schema compatibility.",
  );
  process.exitCode = 1;
}
