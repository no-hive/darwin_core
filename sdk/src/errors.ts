export type ErrorCode =
  | "INVALID_INPUT"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "ABORTED"
  | "HTTP_ERROR"
  | "GRAPHQL_ERROR"
  | "INVALID_RESPONSE"
  | "INDEXING_ERROR"
  | "RESPONSE_TOO_LARGE"
  | "DEPLOYMENT_MISMATCH";
/** Messages contain only a stable code, never endpoint URLs, headers or upstream payloads. */
export class DarwinCoreError extends Error {
  readonly status?: number;
  readonly retryAfter?: string;
  constructor(
    public readonly code: ErrorCode,
    details: { status?: number; retryAfter?: string } = {},
  ) {
    super(code);
    this.name = "DarwinCoreError";
    this.status = details.status;
    this.retryAfter = details.retryAfter;
  }
}
export function check(
  condition: unknown,
  code: ErrorCode = "INVALID_RESPONSE",
): asserts condition {
  if (!condition) throw new DarwinCoreError(code);
}
