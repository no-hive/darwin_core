import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
await build({
  entryPoints: ["backend/src/validation.ts"],
  outfile: ".migration/api/validation.mjs",
  bundle: true,
  format: "esm",
  platform: "node",
  logLevel: "silent",
});
const { jsonBody, command } = await import("../.migration/api/validation.mjs");
const { handleApi } = await import("../.migration/api/worker.mjs");
test("retained API stays disabled without configuration and never trusts an anonymous request", async () => {
  const url = "https://example.test/api/v1/session";
  assert.equal((await handleApi(new Request(url), {})).status, 503);
  const env = {
    DWC_API_ENABLED: "true",
    DWC_SITE_ORIGIN: "https://example.test",
    DWC_DATABASE_URL: "postgresql://unused:unused@unused.neon.tech/test",
  };
  const anonymous = await handleApi(new Request(url), env);
  assert.equal(anonymous.status, 200);
  assert.equal((await anonymous.json()).data.authenticated, false);
  assert.equal(
    (
      await handleApi(
        new Request("https://example.test/api/v1/entities/findings"),
        env,
      )
    ).status,
    401,
  );
  const denied = await handleApi(
    new Request("https://example.test/api/v1/enroll", {
      method: "POST",
      headers: {
        "oai-authenticated-user-id": "test",
        origin: "https://elsewhere.test",
      },
    }),
    env,
  );
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("cache-control"), "private, no-store");
});
test("JSON validation rejects malformed, oversized and invalid-date input", async () => {
  const request = (body) =>
    new Request("https://example.test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
  assert.deepEqual(await jsonBody(request('{"title":"test"}')), {
    title: "test",
  });
  await assert.rejects(jsonBody(request("{")), { code: "invalid_json" });
  await assert.rejects(jsonBody(request("x".repeat(16385))), {
    code: "body_too_large",
  });
  assert.throws(
    () =>
      command({
        operation: "finding.create",
        payload: {
          title: "x",
          scientificName: "x",
          description: "x",
          location: "x",
          evidence: "x",
          visibility: "public",
          date: "2026-02-30",
        },
      }),
    { code: "invalid_input" },
  );
});
