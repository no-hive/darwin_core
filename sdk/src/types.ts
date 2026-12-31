/** Canonical onchain identity. Addresses are lowercase hex; integers are decimal strings. */
export interface Deployment {
  chainId: string;
  contractAddress: string;
}
/** Pin every page to the same block hash for a reproducible indexed snapshot. */
export type BlockReference =
  | { hash: string; number?: never }
  | { number: number; hash?: never };
export interface ReadOptions {
  signal?: AbortSignal;
  block?: BlockReference;
}
export interface Config extends Deployment {
  endpoint: string;
  timeoutMs?: number;
  /** Additional authentication headers. Never put secrets in browser bundles. */
  headers?: RequestInit["headers"];
  fetch?: typeof globalThis.fetch;
  /** Upper bound on the decoded HTTP body, including chunked responses; default 2 MiB. */
  maxResponseBytes?: number;
  /** Expected _meta.deployment identifier, provided by the index operator. */
  expectedDeployment?: string;
}
export interface IndexStatus {
  deployment: string;
  hasIndexingErrors: boolean;
  block: { number: string; hash: string | null; timestamp: string | null };
}
export interface ReadResult<T> {
  data: T;
  meta: IndexStatus;
}
export interface Page<T> extends ReadResult<T[]> {
  nextCursor: string | null;
}
export interface PageOptions extends ReadOptions {
  /** Integer 1–100, default 20. */
  limit?: number;
  /** Reuse only with the same filters, parent observation and pinned block. */
  cursor?: string;
}
export interface FindingFilters extends PageOptions {
  name?: string;
  author?: string;
  journalId?: string;
  journalEnabled?: boolean;
  recordType?: number;
  verified?: boolean;
}
export type EventType = "CREATED" | "VERIFIED" | "VERIFICATION_CANCELLED";
interface Observation {
  id: string;
  version: number;
  journalId: string;
  journalEnabled: boolean;
  name: string;
  /** Identification flag supplied by the observer, not scientific peer review. */
  confidence: boolean;
  /** Raw uint8 protocol value. No Darwin Core basisOfRecord enum is enforced. */
  recordType: number;
  /** Untrusted evidence reference; the client never fetches it. */
  ipfsLink: string;
  /** Observation time: decimal Unix seconds UTC, not milliseconds. */
  observedAt: string;
  /** WGS 84 degrees, converted from E6 integers. */
  latitude: number;
  longitude: number;
  quantity: number;
  method: number;
  verified: boolean;
}
export interface Provenance extends Deployment {
  id: string;
  transactionHash: string;
  logIndex: string;
  blockNumber: string;
  blockHash: string;
  /** Event block time as RFC 3339 UTC. */
  timestamp: string;
  eventType: EventType;
  /** Owner on creation, verifier on verification, null on cancellation (not emitted). */
  actor: string | null;
}
export interface Finding extends Observation {
  author: string;
  recordId: string;
  createdAt: string;
  updatedAt: string;
  latestVersion: Provenance;
}
export interface FindingVersion extends Observation, Provenance {
  finding: { id: string; author: string };
}
