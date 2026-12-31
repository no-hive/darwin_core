import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { contractSchema, validateOperations } from "../scripts/schema.mjs";
import { renderReference } from "../scripts/generate-reference.mjs";
test("SDK operations and all GraphQL documentation examples match the versioned query contract", () => {
  assert.doesNotThrow(() => validateOperations(contractSchema()));
});
test("API Reference is generated from the actual stored entity schema", () => {
  assert.equal(
    readFileSync(
      new URL("../../docs/api-reference.mdx", import.meta.url),
      "utf8",
    ),
    renderReference(),
  );
});
test("SDK TypeScript guide examples compile against the exported client", () => {
  const text = readFileSync(
    new URL("../../docs/sdk.mdx", import.meta.url),
    "utf8",
  );
  const snippets = [...text.matchAll(/```ts\s*\n([\s\S]*?)```/g)].map(
    (m) => m[1],
  );
  assert(snippets.length);
  const filename = path.resolve(import.meta.dirname, "docs-example.ts");
  const source =
    "declare const process:{env:Record<string,string|undefined>};\n" +
    snippets.join("\n").replaceAll('"darwin-core-sdk"', '"../dist/index.js"');
  const options = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    types: [],
  };
  const host = ts.createCompilerHost(options),
    read = host.readFile.bind(host),
    exists = host.fileExists.bind(host);
  host.readFile = (file) => (file === filename ? source : read(file));
  host.fileExists = (file) => file === filename || exists(file);
  const program = ts.createProgram([filename], options, host),
    errors = ts.getPreEmitDiagnostics(program);
  assert.equal(
    errors.length,
    0,
    ts.formatDiagnostics(errors, {
      getCurrentDirectory: () => process.cwd(),
      getCanonicalFileName: (f) => f,
      getNewLine: () => "\n",
    }),
  );
});
