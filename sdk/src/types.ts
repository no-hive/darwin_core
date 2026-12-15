export interface Deployment {
  chainId: string;
  contractAddress: string;
}
export interface Config extends Deployment {
  endpoint: string;
  timeoutMs?: number;
}
export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}
export interface PageOptions {
  limit?: number;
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
export interface IndexStatus {
  deployment: string;
  hasIndexingErrors: boolean;
  block: { number: string; hash: string | null; timestamp: string | null };
}
interface Observation {
  id: string;
  version: number;
  journalId: string;
  journalEnabled: boolean;
  name: string;
  confidence: boolean;
  recordType: number;
  ipfsLink: string;
  observedAt: string;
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
  timestamp: string;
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
