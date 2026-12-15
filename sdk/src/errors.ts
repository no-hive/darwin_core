export type ErrorCode =
  | "INVALID_INPUT"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "HTTP_ERROR"
  | "GRAPHQL_ERROR"
  | "INVALID_RESPONSE"
  | "INDEXING_ERROR";
export class DarwinCoreError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(code);
    this.name = "DarwinCoreError";
  }
}
export function check(
  condition: unknown,
  code: ErrorCode = "INVALID_RESPONSE",
): asserts condition {
  if (!condition) throw new DarwinCoreError(code);
}
