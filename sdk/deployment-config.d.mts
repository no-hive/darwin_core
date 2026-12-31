export const SCHEMA_VERSION: "1.0.0";
export interface DeploymentManifest {
  chainId: string;
  network: string;
  contractAddress: string;
  startBlock: number;
  contractVersion: string;
  schemaVersion: "1.0.0";
  subgraphVersion: "1.0.0";
  subgraphEndpoint?: string;
  subgraphDeployment?: string;
}
export function validateDeployment(value: unknown): DeploymentManifest;
