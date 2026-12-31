/** Public deployment manifest validation shared by the SDK and Subgraph configurator.
 * This validates metadata, not the identity/finality of a running RPC or index. */
export const SCHEMA_VERSION = "0.2.0";
export function validateDeployment(value) {
  const fail = (field) => {
    throw Error("Invalid public deployment field: " + field);
  };
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail("manifest");
  const d = { ...value },
    decimal = /^(0|[1-9][0-9]*)$/;
  if (
    typeof d.chainId !== "string" ||
    d.chainId.length > 78 ||
    !decimal.test(d.chainId) ||
    BigInt(d.chainId) >= 2n ** 256n
  )
    fail("chainId");
  if (typeof d.network !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(d.network))
    fail("network");
  if (
    typeof d.contractAddress !== "string" ||
    !/^0x[0-9a-fA-F]{40}$/.test(d.contractAddress) ||
    /^0x0{40}$/.test(d.contractAddress)
  )
    fail("contractAddress");
  d.contractAddress = d.contractAddress.toLowerCase();
  if (
    !["string", "number"].includes(typeof d.startBlock) ||
    !decimal.test(String(d.startBlock)) ||
    !Number.isSafeInteger(Number(d.startBlock))
  )
    fail("startBlock");
  d.startBlock = Number(d.startBlock);
  if (
    typeof d.contractVersion !== "string" ||
    !(
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(d.contractVersion) ||
      d.contractVersion === "unreleased"
    )
  )
    fail("contractVersion");
  if (d.schemaVersion !== SCHEMA_VERSION) fail("schemaVersion");
  if (d.subgraphVersion !== SCHEMA_VERSION) fail("subgraphVersion");
  if (d.subgraphEndpoint !== undefined) {
    let url;
    try {
      url = new URL(d.subgraphEndpoint);
    } catch {
      fail("subgraphEndpoint");
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      fail("subgraphEndpoint");
    if (
      url.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
      fail("subgraphEndpoint");
  }
  if (
    d.subgraphDeployment !== undefined &&
    (typeof d.subgraphDeployment !== "string" ||
      !/^[A-Za-z0-9_-]{1,200}$/.test(d.subgraphDeployment))
  )
    fail("subgraphDeployment");
  return d;
}
