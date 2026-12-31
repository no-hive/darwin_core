import { check } from "./errors.js";
import { decimal, hex, parseFindingId, parseVersionId } from "./ids.js";
import { transport } from "./transport.js";
import * as q from "./queries.js";
import * as normalize from "./normalize.js";
import type {
  Config,
  Deployment,
  FindingFilters,
  FindingVersion,
  Page,
  PageOptions,
  ReadOptions,
  IndexStatus,
  ReadResult,
  Finding,
} from "./types.js";

function limitOf({ limit = 20 }: PageOptions) {
  check(Number.isInteger(limit) && limit >= 1 && limit <= 100, "INVALID_INPUT");
  return limit;
}
function blockOf({ block }: ReadOptions) {
  if (block === undefined) return undefined;
  check(
    block !== null && typeof block === "object" && !Array.isArray(block),
    "INVALID_INPUT",
  );
  const keys = Object.keys(block);
  check(keys.length === 1, "INVALID_INPUT");
  if (keys[0] === "hash") check(hex(block.hash, 32), "INVALID_INPUT");
  else
    check(
      keys[0] === "number" &&
        Number.isInteger(block.number) &&
        block.number! >= 0 &&
        block.number! <= 2147483647,
      "INVALID_INPUT",
    );
  return block;
}
function page<T>(
  rows: unknown,
  limit: number,
  convert: (row: unknown) => T,
  cursor: (item: T) => string,
  compare: (a: string, b: string) => number,
  after: string | undefined,
  meta: IndexStatus,
): Page<T> {
  check(Array.isArray(rows) && rows.length <= limit + 1);
  const items = rows.map(convert);
  let previous = after;
  // Validate even the lookahead row: otherwise a bad endpoint can loop forever.
  for (const item of items) {
    const key = cursor(item);
    check(previous === undefined || compare(key, previous) > 0);
    previous = key;
  }
  return {
    data: items.slice(0, limit),
    nextCursor: items.length > limit ? cursor(items[limit - 1]) : null,
    meta,
  };
}
const lexical = (a: string, b: string) => (a === b ? 0 : a > b ? 1 : -1);
const numeric = (a: string, b: string) => Number(a) - Number(b);

/** Read-only client for one matching registry/Subgraph. Query methods reject unhealthy indexes. */
export class DarwinCore {
  #context: Deployment;
  #request: ReturnType<typeof transport>;
  #expectedDeployment?: string;
  constructor(config: Config) {
    const {
      endpoint,
      chainId,
      contractAddress,
      timeoutMs = 10000,
      expectedDeployment,
    } = config;
    check(
      typeof endpoint === "string" && URL.canParse(endpoint),
      "INVALID_INPUT",
    );
    const url = new URL(endpoint);
    check(
      ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.hash &&
        decimal(chainId) &&
        hex(contractAddress, 20) &&
        Number.isInteger(timeoutMs) &&
        timeoutMs > 0 &&
        timeoutMs <= 2147483647,
      "INVALID_INPUT",
    );
    check(
      expectedDeployment === undefined ||
        (typeof expectedDeployment === "string" &&
          /^[A-Za-z0-9_-]{1,200}$/.test(expectedDeployment)),
      "INVALID_INPUT",
    );
    this.#context = { chainId, contractAddress };
    this.#request = transport(config);
    this.#expectedDeployment = expectedDeployment;
  }
  async #query(
    query: string,
    variables: object = {},
    options: ReadOptions = {},
  ) {
    const block = blockOf(options),
      result = normalize.object(
        await this.#request(query, { ...variables, block }, options),
      );
    if (result.errors !== undefined) {
      check(Array.isArray(result.errors));
      check(
        !result.errors.some((e) => e?.message === "indexing_error"),
        "INDEXING_ERROR",
      );
      check(!result.errors.length, "GRAPHQL_ERROR");
    }
    const data = normalize.object(result.data),
      status = normalize.status(data._meta);
    check(
      !this.#expectedDeployment ||
        status.deployment === this.#expectedDeployment,
      "DEPLOYMENT_MISMATCH",
    );
    if (block) {
      check(block.hash === undefined || status.block.hash === block.hash);
      check(
        block.number === undefined ||
          status.block.number === String(block.number),
      );
    }
    check(query === q.status || !status.hasIndexingErrors, "INDEXING_ERROR");
    return { data, meta: status };
  }
  /** Return index progress, including an unhealthy flag; this alone is not chain finality. */
  async getStatus(options: ReadOptions = {}) {
    return (await this.#query(q.status, {}, options)).meta;
  }
  /** Read the current observation, or null when absent at the selected indexed block. */
  async getFinding(id: string, options: ReadOptions = {}) {
    return (await this.getFindingWithMeta(id, options)).data;
  }
  /** Retain the exact index block/deployment used for a single observation read. */
  async getFindingWithMeta(
    id: string,
    options: ReadOptions = {},
  ): Promise<ReadResult<Finding | null>> {
    parseFindingId(id, this.#context);
    const { data, meta } = await this.#query(q.finding, { id }, options);
    if (data.finding === null) return { data: null, meta };
    const value = normalize.finding(data.finding, this.#context);
    check(value.id === id);
    return { data: value, meta };
  }
  /** Ascending canonical-ID pages. Keep filters and block unchanged when reusing a cursor. */
  async getFindings(filters: FindingFilters = {}) {
    const limit = limitOf(filters),
      {
        name,
        author,
        journalId,
        journalEnabled,
        recordType,
        verified,
        cursor,
      } = filters;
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
    const { data, meta } = await this.#query(
      q.findings,
      { where, first: limit + 1 },
      filters,
    );
    return page(
      data.findings,
      limit,
      (row) => normalize.finding(row, this.#context),
      (item) => item.id,
      lexical,
      cursor,
      meta,
    );
  }
  /** Event snapshots in ascending sequence; the cursor is a decimal sequence number. */
  async getVersions(id: string, options: PageOptions = {}) {
    parseFindingId(id, this.#context);
    const limit = limitOf(options),
      { cursor } = options;
    check(
      cursor === undefined || (decimal(cursor) && Number(cursor) <= 2147483647),
      "INVALID_INPUT",
    );
    const where = {
      finding: id,
      version_gt: cursor === undefined ? undefined : Number(cursor),
    };
    const { data, meta } = await this.#query(
      q.history,
      { where, first: limit + 1 },
      options,
    );
    return page(
      data.findingVersions,
      limit,
      (row) => normalize.version(row, this.#context, id),
      (item) => String(item.version),
      numeric,
      cursor,
      meta,
    );
  }
  /** Read an event snapshot by canonical version ID. Reorgs can remove snapshots. */
  async getVersion(id: string, options: ReadOptions = {}) {
    return (await this.getVersionWithMeta(id, options)).data;
  }
  async getVersionWithMeta(
    id: string,
    options: ReadOptions = {},
  ): Promise<ReadResult<FindingVersion | null>> {
    const { findingId } = parseVersionId(id, this.#context),
      { data, meta } = await this.#query(q.version, { id }, options);
    if (data.findingVersion === null) return { data: null, meta };
    const value = normalize.version(
      data.findingVersion,
      this.#context,
      findingId,
    );
    check(value.id === id);
    return { data: value, meta };
  }
  /** Format a plain-text citation locally. This does not issue a DOI or verify scientific claims. */
  getCitation(version: FindingVersion) {
    const parts = parseVersionId(version.id, this.#context);
    check(
      parts.findingId === version.finding.id &&
        parts.author === version.finding.author &&
        parts.transactionHash === version.transactionHash &&
        parts.logIndex === version.logIndex,
      "INVALID_INPUT",
    );
    return {
      id: version.id,
      text: `${version.name} (${parts.author}). Observation time (Unix seconds UTC) ${version.observedAt}. Darwin Core ${version.id}. Transaction ${parts.transactionHash}.`,
    };
  }
}
