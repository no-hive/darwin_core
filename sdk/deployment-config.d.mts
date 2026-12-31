export const SCHEMA_VERSION: "0.2.0";
export interface DeploymentManifest {
  chainId: string;
  network: string;
  contractAddress: string;
  startBlock: number;
  contractVersion: string;
  schemaVersion: "0.2.0";
  subgraphVersion: "0.2.0";
  subgraphEndpoint?: string;
  subgraphDeployment?: string;
}
export function validateDeployment(value: unknown): DeploymentManifest;
