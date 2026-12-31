import {
  Address,
  BigInt,
  Bytes,
  dataSource,
  ethereum,
} from "@graphprotocol/graph-ts";
import {
  RecordUpdated,
  RecordVerified,
  VerificationCancelled,
} from "../generated/DarwinCoreProtocol/DarwinCoreProtocol";
import { Finding, FindingVersion } from "../generated/schema";

function findingId(
  event: ethereum.Event,
  owner: Address,
  ticker: BigInt,
): string {
  return (
    "dc:" +
    dataSource.context().getString("chainId") +
    ":" +
    event.address.toHexString() +
    ":" +
    owner.toHexString() +
    ":" +
    ticker.toString()
  );
}

// Each event gets its own immutable snapshot. Reorgs are handled by Graph Node.
function saveSnapshot(
  record: Finding,
  event: ethereum.Event,
  eventType: string,
  actor: Address | null,
): void {
  const id =
    record.id +
    ":" +
    event.transaction.hash.toHexString() +
    ":" +
    event.logIndex.toString();
  const snapshot = new FindingVersion(id);
  snapshot.finding = record.id;
  snapshot.eventType = eventType;
  if (actor !== null) snapshot.actor = actor;
  snapshot.version = record.version;
  snapshot.journalId = record.journalId;
  snapshot.journalEnabled = record.journalEnabled;
  snapshot.name = record.name;
  snapshot.confidence = record.confidence;
  snapshot.recordType = record.recordType;
  snapshot.ipfsLink = record.ipfsLink;
  snapshot.observedAt = record.observedAt;
  snapshot.latitudeE6 = record.latitudeE6;
  snapshot.longitudeE6 = record.longitudeE6;
  snapshot.quantity = record.quantity;
  snapshot.method = record.method;
  snapshot.verified = record.verified;
  snapshot.transactionHash = event.transaction.hash;
  snapshot.logIndex = event.logIndex;
  snapshot.blockNumber = event.block.number;
  snapshot.blockHash = event.block.hash;
  snapshot.timestamp = event.block.timestamp;
  record.latestVersion = id;
  record.updatedAt = event.block.timestamp;
  record.save();
  snapshot.save();
}

export function handleRecordUpdated(event: RecordUpdated): void {
  const p = event.params;
  const id = findingId(event, p.owner, p.ticker);
  assert(Finding.load(id) == null, "Duplicate creation");
  const record = new Finding(id);
  record.author = p.owner;
  record.recordId = p.ticker;
  record.version = 1;
  record.createdAt = event.block.timestamp;
  record.journalId = p.journalId;
  record.journalEnabled = p.journalEnabled;
  record.name = p.name;
  record.confidence = p.confidence;
  record.recordType = p.recordType;
  record.ipfsLink = p.IPFSLink;
  record.observedAt = p.dateAndTime;
  record.latitudeE6 = p.latitudeE6;
  record.longitudeE6 = p.longitudeE6;
  record.quantity = p.quantity;
  record.method = p.method;
  assert(!p.verified, "Creation must be unverified");
  assert(
    p.dateAndTime.le(event.block.timestamp),
    "Observation time exceeds creation",
  );
  assert(
    p.journalEnabled ||
      p.journalId.equals(Bytes.fromHexString("0x0000000000000000")),
    "Standalone journal ID",
  );
  record.verified = p.verified;
  saveSnapshot(record, event, "CREATED", p.owner);
}

function changeVerification(
  event: ethereum.Event,
  owner: Address,
  ticker: BigInt,
  journal: Bytes,
  verified: boolean,
  actor: Address | null,
): void {
  const record = Finding.load(findingId(event, owner, ticker));
  if (!record) throw new Error("Missing creation event. Check startBlock.");
  assert(record.journalEnabled, "Standalone verification");
  assert(record.journalId.equals(journal), "Unexpected journal");
  assert(record.verified != verified, "Repeated verification state");
  record.verified = verified;
  record.version += 1;
  saveSnapshot(
    record,
    event,
    verified ? "VERIFIED" : "VERIFICATION_CANCELLED",
    actor,
  );
}

export function handleRecordVerified(event: RecordVerified): void {
  const p = event.params;
  changeVerification(event, p.owner, p.ticker, p.journalId, true, p.verifier);
}

export function handleVerificationCancelled(
  event: VerificationCancelled,
): void {
  const p = event.params;
  changeVerification(event, p.owner, p.ticker, p.journalId, false, null); // Cancellation does not emit the executor; transaction.from can differ.
}
