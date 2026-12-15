import { check, DarwinCoreError } from "./errors.js";
import { decimal, hex, parseFindingId, parseVersionId } from "./ids.js";
import * as q from "./queries.js";
import * as normalize from "./normalize.js";
import type {
  Config,
  Deployment,
  FindingFilters,
  FindingVersion,
  Page,
  PageOptions,
} from "./types.js";

function limitOf({ limit = 20 }: PageOptions) {
  check(Number.isInteger(limit) && limit >= 1 && limit <= 100, "INVALID_INPUT");
  return limit;
}
function page<T>(
  rows: unknown,
  limit: number,
  convert: (row: unknown) => T,
  cursor: (item: T) => string,
): Page<T> {
  check(Array.isArray(rows) && rows.length <= limit + 1);
  const items = rows.map(convert);
  return {
    data: items.slice(0, limit),
    nextCursor: items.length > limit ? cursor(items[limit - 1]) : null,
  };
}

export class DarwinCore {
  #endpoint: string;
  #timeout: number;
  #context: Deployment;
  constructor({
    endpoint,
    chainId,
    contractAddress,
    timeoutMs = 10000,
  }: Config) {
    check(
      typeof endpoint === "string" &&
        URL.canParse(endpoint) &&
        ["http:", "https:"].includes(new URL(endpoint).protocol) &&
        decimal(chainId) &&
        hex(contractAddress, 20) &&
        Number.isInteger(timeoutMs) &&
        timeoutMs > 0 &&
        timeoutMs <= 2147483647,
      "INVALID_INPUT",
    );
    this.#endpoint = endpoint;
    this.#timeout = timeoutMs;
    this.#context = { chainId, contractAddress };
  }

  async #query(query: string, variables: object = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.#timeout);
    let raw: string;
    try {
      const response = await fetch(this.#endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
        signal: controller.signal,
      });
      check(response.ok, "HTTP_ERROR");
      raw = await response.text();
    } catch (error) {
      if (error instanceof DarwinCoreError) throw error;
      throw new DarwinCoreError(
        controller.signal.aborted ? "TIMEOUT" : "NETWORK_ERROR",
      );
    } finally {
      clearTimeout(timer);
    }
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new DarwinCoreError("INVALID_RESPONSE");
    }
    const result = normalize.object(body);
    if (result.errors !== undefined) {
      check(Array.isArray(result.errors));
      check(
        !result.errors.some((e) => e?.message === "indexing_error"),
        "INDEXING_ERROR",
      );
      check(!result.errors.length, "GRAPHQL_ERROR");
    }
    const data = normalize.object(result.data);
    const status = normalize.status(data._meta);
    check(query === q.status || !status.hasIndexingErrors, "INDEXING_ERROR");
    return { data, status };
  }

  async getStatus() {
    return (await this.#query(q.status)).status;
  }
  async getFinding(id: string) {
    parseFindingId(id, this.#context);
    const { data } = await this.#query(q.finding, { id });
    if (data.finding === null) return null;
    const result = normalize.finding(data.finding, this.#context);
    check(result.id === id);
    return result;
  }
  async getFindings(filters: FindingFilters = {}) {
    const limit = limitOf(filters);
    const { name, author, journalId, journalEnabled, recordType, verified, cursor } = filters;
    check(
      (name === undefined || typeof name === "string") &&
        (author === undefined || hex(author, 20)) &&
        (journalEnabled === undefined || typeof journalEnabled === "boolean") &&
        (journalId === undefined || hex(journalId, 8)) &&
        (recordType === undefined ||
          (Number.isInteger(recordType) &&
            recordType >= 0 &&
            recordType <= 255)) &&
        (verified === undefined || typeof verified === "boolean"),
      "INVALID_INPUT",
    );
    if (cursor !== undefined) parseFindingId(cursor, this.#context);
    const where = {
      name_contains_nocase: name,
      author,
      journalId,
      journalEnabled,
      recordType,
      verified,
      id_gt: cursor,
    };
    const { data } = await this.#query(q.findings, { where, first: limit + 1 });
    return page(
      data.findings,
      limit,
      (row) => normalize.finding(row, this.#context),
      (item) => item.id,
    );
  }
  async getVersions(id: string, options: PageOptions = {}) {
    parseFindingId(id, this.#context);
    const limit = limitOf(options);
    const { cursor } = options;
    check(
      cursor === undefined || (decimal(cursor) && Number(cursor) <= 2147483647),
      "INVALID_INPUT",
    );
    const where = {
      finding: id,
      version_gt: cursor === undefined ? undefined : Number(cursor),
    };
    const { data } = await this.#query(q.history, { where, first: limit + 1 });
    return page(
      data.findingVersions,
      limit,
      (row) => normalize.version(row, this.#context, id),
      (item) => String(item.version),
    );
  }
  async getVersion(id: string) {
    const { findingId } = parseVersionId(id, this.#context);
    const { data } = await this.#query(q.version, { id });
    if (data.findingVersion === null) return null;
    const result = normalize.version(
      data.findingVersion,
      this.#context,
      findingId,
    );
    check(result.id === id);
    return result;
  }
  getCitation(version: FindingVersion) {
    const parts = parseVersionId(version.id, this.#context);
    check(
      parts.findingId === version.finding.id &&
        parts.author === version.finding.author &&
        parts.transactionHash === version.transactionHash,
      "INVALID_INPUT",
    );
    return {
      id: version.id,
      text: `${version.name} (${parts.author}). Observation time (Unix seconds UTC) ${version.observedAt}. Darwin Core ${version.id}. Transaction ${parts.transactionHash}.`,
    };
  }
}
