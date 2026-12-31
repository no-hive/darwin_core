import { validateDeployment } from "../deployment-config.mjs";
import { DarwinCoreError } from "./errors.js";
import type { Config } from "./types.js";
export { validateDeployment, SCHEMA_VERSION } from "../deployment-config.mjs";
export type { DeploymentManifest } from "../deployment-config.mjs";
/** Convert reviewed public manifest fields to SDK settings. Add secret headers separately. */
export function configFromDeployment(value: unknown): Config {
  try {
    const d = validateDeployment(value);
    if (!d.subgraphEndpoint) throw Error();
    return {
      endpoint: d.subgraphEndpoint,
      chainId: d.chainId,
      contractAddress: d.contractAddress,
      expectedDeployment: d.subgraphDeployment,
    };
  } catch {
    throw new DarwinCoreError("INVALID_INPUT");
  }
}
