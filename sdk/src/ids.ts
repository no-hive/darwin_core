import { check } from "./errors.js";
import type { Deployment } from "./types.js";

export function decimal(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^(0|[1-9]\d*)$/.test(value) &&
    value.length <= 78 &&
    BigInt(value) < 2n ** 256n
  );
}
export function hex(value: unknown, bytes: number): value is string {
  return (
    typeof value === "string" &&
    value.length === 2 + 2 * bytes &&
    /^0x[0-9a-f]+$/.test(value)
  );
}
/** Build a canonical observation ID without losing uint256 ticker precision. */
export function findingId(
  context: Deployment,
  author: string,
  recordId: string,
) {
  const { chainId, contractAddress } = context;
  check(
    decimal(chainId) &&
      hex(contractAddress, 20) &&
      hex(author, 20) &&
      decimal(recordId),
    "INVALID_INPUT",
  );
  return ["dc", chainId, contractAddress, author, recordId].join(":");
}
/** Validate syntax and optional registry identity; this does not query existence or chain finality. */
export function parseFindingId(id: string, context?: Deployment) {
  check(typeof id === "string", "INVALID_INPUT");
  const [, chainId, contractAddress, author, recordId] = id.split(":");
  const parts = { chainId, contractAddress, author, recordId };
  check(
    findingId(parts, author, recordId) === id &&
      (!context ||
        (chainId === context.chainId &&
          contractAddress === context.contractAddress)),
    "INVALID_INPUT",
  );
  return parts;
}
/** Append exact event transaction hash and log position to the observation ID. */
export function versionId(
  id: string,
  transactionHash: string,
  logIndex: string,
) {
  parseFindingId(id);
  check(hex(transactionHash, 32) && decimal(logIndex), "INVALID_INPUT");
  return [id, transactionHash, logIndex].join(":");
}
/** Parse a snapshot identity; preserve all integer strings in downstream storage. */
export function parseVersionId(id: string, context?: Deployment) {
  check(typeof id === "string", "INVALID_INPUT");
  const fields = id.split(":");
  const findingId = fields.slice(0, 5).join(":");
  const [transactionHash, logIndex] = fields.slice(5);
  const parts = parseFindingId(findingId, context);
  check(
    versionId(findingId, transactionHash, logIndex) === id,
    "INVALID_INPUT",
  );
  return { ...parts, findingId, transactionHash, logIndex };
}
