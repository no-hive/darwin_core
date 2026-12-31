import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  DarwinCore,
  findingId,
  versionId,
  parseVersionId,
} from "../dist/index.js";

const config = {
  endpoint: "https://example.invalid/secret",
  chainId: "31337",
  contractAddress: "0x" + "a".repeat(40),
};
const author = "0x" + "b".repeat(40),
  hash = "0x" + "c".repeat(64);
const recordId = "9007199254740993";
const id = findingId(config, author, recordId);
const latestVersion = {
  id: versionId(id, hash, "2"),
  transactionHash: hash,
  logIndex: "2",
  blockNumber: recordId,
  blockHash: hash,
  timestamp: "1700000000",
  eventType: "VERIFICATION_CANCELLED",
  actor: null,
};
const finding = {
  id,
  author,
  recordId,
  latestVersion,
  version: 3,
  name: "Bombus",
  recordType: 1,
  verified: false,
  confidence: true,
  quantity: 3,
  method: 0,
  latitudeE6: -1234567,
  longitudeE6: 4567890,
  observedAt: "1600000000",
  createdAt: "1600000000",
  updatedAt: "1700000000",
  ipfsLink: "ipfs://test",
  journalId: "0x1122334455667788",
  journalEnabled: true,
};
const snapshot = { ...finding, ...latestVersion, finding: { id, author } };
const meta = {
  deployment: "test",
  hasIndexingErrors: false,
  block: { number: 7, hash, timestamp: 1700000000 },
};
const client = new DarwinCore(config);
const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});
let request;
function respond(data, errors = undefined) {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, config.endpoint);
    request = JSON.parse(options.body);
    return Response.json({ data: { _meta: meta, ...data }, errors });
  };
}
test("canonical IDs and deployment checks", async () => {
  assert.equal(parseVersionId(snapshot.id).recordId, recordId);
  for (const bad of [
    id + ":0",
    id.replace("31337", "1"),
    id.replace(recordId, "01"),
    id.toUpperCase(),
  ]) {
    await assert.rejects(client.getFinding(bad), { code: "INVALID_INPUT" });
  }
});
test("precision, coordinates, provenance and local citation", async () => {
  respond({ finding, findingVersion: snapshot });
  const {data:current} = await client.getFinding(id);
  assert.equal(current.journalEnabled, true);
  assert.equal(current.latitude, -1.234567);
  assert.equal(current.observedAt, "1600000000");
  assert.equal(current.latestVersion.blockNumber, recordId);
  assert.equal(current.updatedAt, "2023-11-14T22:13:20.000Z");
  const {data:version} = await client.getVersion(snapshot.id);
  assert.equal(version.journalEnabled, true);
  globalThis.fetch = () => {
    throw Error();
  };
  assert.ok(client.getCitation(version).text.includes(snapshot.id));
});
test("standalone mode is explicit and cannot be verified", async () => {
  const standalone = {
    ...finding,
    version: 1,
    createdAt: "1700000000",
    journalId: "0x0000000000000000",
    journalEnabled: false,
    latestVersion: { ...latestVersion, eventType: "CREATED", actor: author },
  };
  respond({ findings: [standalone] });
  const page = await client.getFindings({ journalEnabled: false });
  assert.equal(request.variables.where.journalEnabled, false);
  assert.equal(page.data[0].journalEnabled, false);
  respond({ finding: { ...standalone, verified: true } });
  await assert.rejects(client.getFinding(id), { code: "INVALID_RESPONSE" });
});

test("variables, filters and lookahead", async () => {
  const extraId = findingId(config, author, "9007199254740994");
  const extra = {
    ...finding,
    recordId: "9007199254740994",
    id: extraId,
    latestVersion: { ...latestVersion, id: versionId(extraId, hash, "2") },
  };
  respond({ findings: [finding, extra] });
  const first = await client.getFindings({
    name: "Bombus",
    verified: false,
    limit: 1,
  });
  assert.equal(first.data.length, 1);
  assert.equal(first.nextCursor, id);
  assert.deepEqual(request.variables, {
    where: { name_contains_nocase: "Bombus", verified: false },
    first: 2,
  });
  assert.ok(!request.query.includes("Bombus"));
  respond({ findings: [] });
  assert.equal(
    (await client.getFindings({ cursor: id, limit: 100 })).nextCursor,
    null,
  );
  assert.equal(request.variables.where.id_gt, id);
  assert.equal(request.variables.first, 101);
  await client.getFindings();
  assert.equal(request.variables.first, 21);
  for (const limit of [0, 101, 1.5])
    await assert.rejects(client.getFindings({ limit }), {
      code: "INVALID_INPUT",
    });
});
test("numeric history cursor", async () => {
  respond({
    findingVersions: [
      {
        ...snapshot,
        id: versionId(id, hash, "1"),
        version: 2,
        logIndex: "1",
        verified: true,
        eventType: "VERIFIED",
        actor: author,
      },
      snapshot,
    ],
  });
  const page = await client.getVersions(id, { cursor: "1", limit: 1 });
  assert.equal(page.nextCursor, "2");
  assert.deepEqual(request.variables.where, { finding: id, version_gt: 1 });
});
test("absence, partial data, malformed responses and index health", async () => {
  respond({ finding: null });
  assert.equal((await client.getFinding(id)).data, null);
  respond({ finding: null }, [{ message: "secret" }]);
  await assert.rejects(client.getFinding(id), {
    code: "GRAPHQL_ERROR",
    message: "GRAPHQL_ERROR",
  });
  respond({ _meta: { ...meta, hasIndexingErrors: true }, finding: null });
  assert.equal((await client.getStatus()).hasIndexingErrors, true);
  await assert.rejects(client.getFinding(id), { code: "INDEXING_ERROR" });
  for (const row of [
    undefined,
    {},
    { ...finding, latitudeE6: 90000001 },
    { ...finding, recordId: 1 },
    { ...finding, latestVersion: {} },
  ]) {
    respond({ finding: row });
    await assert.rejects(client.getFinding(id), { code: "INVALID_RESPONSE" });
  }
});
test("transport failures stay distinct and redact secrets", async () => {
  globalThis.fetch = async () => new Response("invalid");
  await assert.rejects(client.getStatus(), { code: "INVALID_RESPONSE" });
  globalThis.fetch = async () => new Response("", { status: 503 });
  await assert.rejects(client.getStatus(), { code: "HTTP_ERROR" });
  globalThis.fetch = async () => {
    throw Error(config.endpoint);
  };
  await assert.rejects(client.getStatus(), {
    code: "NETWORK_ERROR",
    message: "NETWORK_ERROR",
  });
  globalThis.fetch = async (_, options) =>
    new Promise((_, reject) =>
      options.signal.addEventListener("abort", () => reject(Error())),
    );
  await assert.rejects(
    new DarwinCore({ ...config, timeoutMs: 5 }).getStatus(),
    { code: "TIMEOUT" },
  );
});

test("rejects future observation times and inconsistent current chronology", async () => {
  for (const invalid of [
    { ...finding, observedAt: "1800000000" },
    { ...finding, createdAt: "1800000000" },
    { ...finding, updatedAt: "1699999999" },
  ]) {
    respond({ finding: invalid });
    await assert.rejects(client.getFinding(id), { code: "INVALID_RESPONSE" });
  }
  respond({ findingVersion: { ...snapshot, observedAt: "1800000000" } });
  await assert.rejects(client.getVersion(snapshot.id), {
    code: "INVALID_RESPONSE",
  });
});
test("bad endpoint rows cannot repeat a cursor, duplicate an ID or reverse history", async () => {
  respond({ findings: [finding, finding] });
  await assert.rejects(client.getFindings({ limit: 1 }), {
    code: "INVALID_RESPONSE",
  });
  respond({ findings: [finding] });
  await assert.rejects(client.getFindings({ cursor: id }), {
    code: "INVALID_RESPONSE",
  });
  respond({ findingVersions: [snapshot, snapshot] });
  await assert.rejects(client.getVersions(id), { code: "INVALID_RESPONSE" });
  respond({ findingVersions: [snapshot] });
  await assert.rejects(client.getVersions(id, { cursor: "3" }), {
    code: "INVALID_RESPONSE",
  });
});
test("metadata belongs to each read and pinned blocks are checked", async () => {
  respond({ findings: [finding], finding });
  const page = await client.getFindings({ block: { hash } });
  assert.equal(page.meta.block.hash, hash);
  assert.deepEqual(request.variables.block, { hash });
  assert.equal((await client.getFinding(id)).meta.deployment, "test");
  const mismatch = new DarwinCore({ ...config, expectedDeployment: "other" });
  await assert.rejects(mismatch.getStatus(), { code: "DEPLOYMENT_MISMATCH" });
  await assert.rejects(client.getStatus({ block: { number: 8 } }), {
    code: "INVALID_RESPONSE",
  });
  await assert.rejects(client.getStatus({ block: { number: -1 } }), {
    code: "INVALID_INPUT",
  });
});
test("transport supports private headers, cancellation and bounded chunked bodies", async () => {
  let sawHeaders = false;
  const custom = new DarwinCore({
    ...config,
    headers: { Authorization: "Bearer test-secret" },
    fetch: async (_url, options) => {
      sawHeaders =
        new Headers(options.headers).get("authorization") ===
        "Bearer test-secret";
      assert.equal(options.redirect, "error");
      return Response.json({ data: { _meta: meta } });
    },
  });
  await custom.getStatus();
  assert(sawHeaders);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(custom.getStatus({ signal: controller.signal }), {
    code: "ABORTED",
  });
  const pending = new AbortController();
  const aborting = new DarwinCore({
    ...config,
    fetch: async (_url, options) =>
      new Promise((_resolve, reject) =>
        options.signal.addEventListener("abort", () => reject(Error("hidden"))),
      ),
  });
  const read = aborting.getStatus({ signal: pending.signal });
  pending.abort();
  await assert.rejects(read, { code: "ABORTED" });
  let cancelled = false;
  const limited = new DarwinCore({
    ...config,
    maxResponseBytes: 4,
    fetch: async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("12345"));
          },
          cancel() {
            cancelled = true;
          },
        }),
      ),
  });
  await assert.rejects(limited.getStatus(), { code: "RESPONSE_TOO_LARGE" });
  assert(cancelled);
});
test("HTTP diagnostics are safe and carry retry information", async () => {
  const failing = new DarwinCore({
    ...config,
    fetch: async () =>
      new Response("private upstream body", {
        status: 429,
        headers: { "retry-after": "30" },
      }),
  });
  await assert.rejects(failing.getStatus(), {
    code: "HTTP_ERROR",
    status: 429,
    retryAfter: "30",
    message: "HTTP_ERROR",
  });
});
