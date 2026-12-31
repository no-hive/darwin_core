import { check, DarwinCoreError } from "./errors.js";
import type { Config, ReadOptions } from "./types.js";

/** Bound bytes while streaming so Content-Length is never trusted as the only limit. */
async function readBody(response: Response, max: number) {
  const length = response.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > max) {
    await response.body?.cancel();
    throw new DarwinCoreError("RESPONSE_TOO_LARGE");
  }
  const reader = response.body?.getReader();
  check(reader);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new DarwinCoreError("RESPONSE_TOO_LARGE");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ) as unknown;
  } catch {
    throw new DarwinCoreError("INVALID_RESPONSE");
  }
}
export function transport(config: Config) {
  const timeout = config.timeoutMs ?? 10000,
    max = config.maxResponseBytes ?? 2097152;
  check(Number.isInteger(max) && max >= 1 && max <= 67108864, "INVALID_INPUT");
  check(
    config.fetch === undefined || typeof config.fetch === "function",
    "INVALID_INPUT",
  );
  let headers: Headers;
  try {
    headers = new Headers(config.headers);
  } catch {
    throw new DarwinCoreError("INVALID_INPUT");
  }
  headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");
  // Resolve native fetch at request time, allowing offline test replacements too.
  return async (
    query: string,
    variables: object,
    options: ReadOptions = {},
  ) => {
    const signal = options.signal;
    check(
      signal === undefined || signal instanceof AbortSignal,
      "INVALID_INPUT",
    );
    if (signal?.aborted) throw new DarwinCoreError("ABORTED");
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeout);
    try {
      const response = await (config.fetch ?? globalThis.fetch)(
        config.endpoint,
        {
          method: "POST",
          headers: new Headers(headers),
          body: JSON.stringify({ query, variables }),
          signal: controller.signal,
          redirect: "error",
          credentials: "omit",
        },
      );
      if (!response.ok) {
        const retry = response.headers.get("retry-after");
        const httpDate =
          /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/;
        const retryAfter =
          retry &&
          retry.length <= 128 &&
          (/^[0-9]+$/.test(retry) ||
            (httpDate.test(retry) && Number.isFinite(Date.parse(retry))))
            ? retry
            : undefined;
        await response.body?.cancel();
        throw new DarwinCoreError("HTTP_ERROR", {
          status: response.status,
          retryAfter,
        });
      }
      return await readBody(response, max);
    } catch (error) {
      if (error instanceof DarwinCoreError) throw error;
      throw new DarwinCoreError(
        timedOut ? "TIMEOUT" : signal?.aborted ? "ABORTED" : "NETWORK_ERROR",
      );
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  };
}
