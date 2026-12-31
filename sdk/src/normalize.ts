import { check } from "./errors.js";
import { decimal, hex, findingId, versionId } from "./ids.js";
import type {
  Deployment,
  Finding,
  FindingVersion,
  IndexStatus,
  Provenance,
  EventType,
} from "./types.js";

export function object(value: unknown): Record<string, unknown> {
  check(value !== null && typeof value === "object" && !Array.isArray(value));
  return value as Record<string, unknown>;
}
function string(value: unknown) {
  check(typeof value === "string");
  return value;
}
function boolean(value: unknown) {
  check(typeof value === "boolean");
  return value;
}
function integer(value: unknown, max: number, min = 0) {
  check(
    typeof value === "number" &&
      Number.isInteger(value) &&
      value >= min &&
      value <= max,
  );
  return value;
}
function unsigned(value: unknown) {
  check(decimal(value));
  return value;
}
function bytes(value: unknown, size: number) {
  check(hex(value, size));
  return value;
}
function utc(value: unknown) {
  const seconds = unsigned(value);
  check(BigInt(seconds) <= 253402300799n);
  return new Date(Number(seconds) * 1000).toISOString();
}
export function status(value: unknown): IndexStatus {
  const m = object(value),
    b = object(m.block);
  return {
    deployment: string(m.deployment),
    hasIndexingErrors: boolean(m.hasIndexingErrors),
    block: {
      number: String(integer(b.number, Number.MAX_SAFE_INTEGER)),
      hash: b.hash === null ? null : bytes(b.hash, 32),
      timestamp:
        b.timestamp === null
          ? null
          : utc(
              typeof b.timestamp === "number"
                ? String(b.timestamp)
                : b.timestamp,
            ),
    },
  };
}
function observation(row: Record<string, unknown>) {
  check(
    row.journalEnabled ||
      (row.journalId === "0x0000000000000000" && row.verified === false),
  );
  const observedAt = unsigned(row.observedAt);
  check(BigInt(observedAt) < 2n ** 64n);
  return {
    id: string(row.id),
    version: integer(row.version, 2147483647, 1),
    journalId: bytes(row.journalId, 8),
    journalEnabled: boolean(row.journalEnabled),
    name: string(row.name),
    confidence: boolean(row.confidence),
    recordType: integer(row.recordType, 255),
    ipfsLink: string(row.ipfsLink),
    observedAt,
    latitude: integer(row.latitudeE6, 90000000, -90000000) / 1e6,
    longitude: integer(row.longitudeE6, 180000000, -180000000) / 1e6,
    quantity: integer(row.quantity, 65535),
    method: integer(row.method, 255),
    verified: boolean(row.verified),
  };
}
function provenance(
  value: unknown,
  id: string,
  context: Deployment,
): Provenance {
  const row = object(value),
    transactionHash = bytes(row.transactionHash, 32),
    logIndex = unsigned(row.logIndex);
  check(row.id === versionId(id, transactionHash, logIndex));
  return {
    id: string(row.id),
    chainId: context.chainId,
    contractAddress: context.contractAddress,
    transactionHash,
    logIndex,
    blockNumber: unsigned(row.blockNumber),
    blockHash: bytes(row.blockHash, 32),
    timestamp: utc(row.timestamp),
    ...eventIdentity(row),
  };
}
function eventIdentity(row: Record<string, unknown>): {
  eventType: EventType;
  actor: string | null;
} {
  const eventType = row.eventType;
  check(
    eventType === "CREATED" ||
      eventType === "VERIFIED" ||
      eventType === "VERIFICATION_CANCELLED",
  );
  const actor = row.actor === null ? null : bytes(row.actor, 20);
  check(
    eventType === "VERIFICATION_CANCELLED" ? actor === null : actor !== null,
  );
  return { eventType, actor };
}
function eventState(row: Record<string, unknown>, author: string) {
  const event = eventIdentity(row);
  check(
    row.eventType === "CREATED"
      ? row.version === 1 && row.verified === false && event.actor === author
      : row.version !== 1 &&
          row.journalEnabled === true &&
          row.verified === (row.eventType === "VERIFIED"),
  );
}
export function finding(value: unknown, context: Deployment): Finding {
  const row = object(value),
    author = bytes(row.author, 20),
    recordId = unsigned(row.recordId);
  const id = findingId(context, author, recordId);
  check(id === row.id);
  const latest = object(row.latestVersion);
  check(BigInt(unsigned(row.observedAt)) <= BigInt(unsigned(row.createdAt)));
  check(BigInt(unsigned(row.createdAt)) <= BigInt(unsigned(row.updatedAt)));
  check(row.updatedAt === latest.timestamp);
  check(row.version !== 1 || row.createdAt === row.updatedAt);
  eventState(
    { ...row, eventType: latest.eventType, actor: latest.actor },
    author,
  );
  return {
    ...observation(row),
    author,
    recordId,
    createdAt: utc(row.createdAt),
    updatedAt: utc(row.updatedAt),
    latestVersion: provenance(row.latestVersion, id, context),
  };
}
export function version(
  value: unknown,
  context: Deployment,
  id: string,
): FindingVersion {
  const row = object(value),
    parent = object(row.finding);
  check(parent.id === id && parent.author === id.split(":")[3]);
  check(BigInt(unsigned(row.observedAt)) <= BigInt(unsigned(row.timestamp)));
  eventState(row, string(parent.author));
  return {
    ...observation(row),
    ...provenance(row, id, context),
    finding: { id, author: string(parent.author) },
  };
}
