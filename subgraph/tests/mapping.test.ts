import { FindingVersion } from "../generated/schema";
import {
  Address,
  BigInt,
  Bytes,
  DataSourceContext,
  ethereum,
} from "@graphprotocol/graph-ts";
import {
  assert,
  beforeEach,
  clearStore,
  dataSourceMock,
  newMockEvent,
  test,
} from "matchstick-as/assembly/index";
import {
  RecordUpdated,
  RecordVerified,
  VerificationCancelled,
} from "../generated/DarwinCoreProtocol/DarwinCoreProtocol";
import {
  handleRecordUpdated,
  handleRecordVerified,
  handleVerificationCancelled,
} from "../src/mapping";

const owner = "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";
const contract = "0x5fbdb2315678afecb367f032d93f642f64180aa3";

function chain(value: string): void {
  const context = new DataSourceContext();
  context.setString("chainId", value);
  dataSourceMock.setContext(context);
}

beforeEach(() => {
  clearStore();
  chain("31337");
});

function eventAt(index: i32, author: string = owner): ethereum.Event {
  const e = newMockEvent();
  e.address = Address.fromString(contract);
  e.logIndex = BigInt.fromI32(index);
  e.block.number = BigInt.fromI32(index + 4);
  e.block.timestamp = BigInt.fromI32(1800000000 + index);
  e.parameters = [
    new ethereum.EventParam(
      "owner",
      ethereum.Value.fromAddress(Address.fromString(author)),
    ),
    new ethereum.EventParam(
      "ticker",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(1)),
    ),
    new ethereum.EventParam(
      "journalId",
      ethereum.Value.fromFixedBytes(Bytes.fromHexString("0x1122334455667788")),
    ),
  ];
  return e;
}

function create(
  author: string = owner,
  enabled: boolean = true,
  registry: string = contract,
): void {
  const e = changetype<RecordUpdated>(eventAt(0, author));
  e.address = Address.fromString(registry);
  if (!enabled) {
    e.parameters[2] = new ethereum.EventParam(
      "journalId",
      ethereum.Value.fromFixedBytes(Bytes.fromHexString("0x0000000000000000")),
    );
  }
  e.parameters = e.parameters.concat([
    new ethereum.EventParam(
      "journalEnabled",
      ethereum.Value.fromBoolean(enabled),
    ),
    new ethereum.EventParam("name", ethereum.Value.fromString("Bombus")),
    new ethereum.EventParam("confidence", ethereum.Value.fromBoolean(true)),
    new ethereum.EventParam("recordType", ethereum.Value.fromI32(2)),
    new ethereum.EventParam(
      "IPFSLink",
      ethereum.Value.fromString("ipfs://test"),
    ),
    new ethereum.EventParam(
      "dateAndTime",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(1700000000)),
    ),
    new ethereum.EventParam("latitudeE6", ethereum.Value.fromI32(-1234567)),
    new ethereum.EventParam("longitudeE6", ethereum.Value.fromI32(4567890)),
    new ethereum.EventParam("quantity", ethereum.Value.fromI32(4)),
    new ethereum.EventParam("method", ethereum.Value.fromI32(1)),
    new ethereum.EventParam("verified", ethereum.Value.fromBoolean(false)),
  ]);
  handleRecordUpdated(e);
}

test("preserves history across verification and cancellation", () => {
  create();
  const verify = changetype<RecordVerified>(eventAt(1));
  verify.parameters.push(
    new ethereum.EventParam(
      "verifier",
      ethereum.Value.fromAddress(Address.fromString(owner)),
    ),
  );
  handleRecordVerified(verify);
  handleVerificationCancelled(changetype<VerificationCancelled>(eventAt(2)));
  const id = "dc:31337:" + contract + ":" + owner + ":1";
  const prefix = id + ":" + verify.transaction.hash.toHexString() + ":";
  assert.entityCount("Finding", 1);
  assert.entityCount("FindingVersion", 3);
  assert.fieldEquals("Finding", id, "version", "3");
  assert.fieldEquals("Finding", id, "createdAt", "1800000000");
  assert.fieldEquals("Finding", id, "latestVersion", prefix + "2");
  for (let i = 0; i < 3; i++) {
    const key = prefix + i.toString();
    assert.fieldEquals(
      "FindingVersion",
      key,
      "verified",
      i == 1 ? "true" : "false",
    );
    assert.fieldEquals("FindingVersion", key, "journalEnabled", "true");
    assert.fieldEquals(
      "FindingVersion",
      key,
      "eventType",
      i == 0 ? "CREATED" : i == 1 ? "VERIFIED" : "VERIFICATION_CANCELLED",
    );
    assert.fieldEquals("FindingVersion", key, "name", "Bombus");
    assert.fieldEquals("FindingVersion", key, "latitudeE6", "-1234567");
    assert.fieldEquals(
      "FindingVersion",
      key,
      "blockNumber",
      (4 + i).toString(),
    );
  }
});

test("stores standalone mode on both entities", () => {
  create(owner, false);
  const id = "dc:31337:" + contract + ":" + owner + ":1";
  const key = id + ":" + eventAt(0).transaction.hash.toHexString() + ":0";
  assert.fieldEquals("Finding", id, "journalEnabled", "false");
  assert.fieldEquals("FindingVersion", key, "journalEnabled", "false");
  assert.fieldEquals("Finding", id, "journalId", "0x0000000000000000");
});

test("separates owners and deployments", () => {
  create();
  create("0x1111111111111111111111111111111111111111");
  chain("1");
  create();
  chain("31337");
  create(owner, true, "0x2222222222222222222222222222222222222222");
  assert.entityCount("Finding", 4);
});

test(
  "fails on missing creation",
  () => {
    handleVerificationCancelled(changetype<VerificationCancelled>(eventAt(2)));
  },
  true,
);

test(
  "duplicate creation fails",
  () => {
    create();
    create();
  },
  true,
);
test(
  "journal mismatch fails",
  () => {
    create();
    const e = changetype<RecordVerified>(eventAt(1));
    e.parameters[2] = new ethereum.EventParam(
      "journalId",
      ethereum.Value.fromFixedBytes(Bytes.fromHexString("0x8877665544332211")),
    );
    e.parameters.push(
      new ethereum.EventParam(
        "verifier",
        ethereum.Value.fromAddress(Address.fromString(owner)),
      ),
    );
    handleRecordVerified(e);
  },
  true,
);
test(
  "standalone verification fails",
  () => {
    create(owner, false);
    const e = changetype<RecordVerified>(eventAt(1));
    e.parameters.push(
      new ethereum.EventParam(
        "verifier",
        ethereum.Value.fromAddress(Address.fromString(owner)),
      ),
    );
    handleRecordVerified(e);
  },
  true,
);
test("verification actor and separate transaction snapshots are preserved", () => {
  create();
  const verifier = "0x1111111111111111111111111111111111111111";
  const e = changetype<RecordVerified>(eventAt(1));
  e.transaction.hash = Bytes.fromHexString("0x" + "11".repeat(32));
  e.parameters.push(
    new ethereum.EventParam(
      "verifier",
      ethereum.Value.fromAddress(Address.fromString(verifier)),
    ),
  );
  handleRecordVerified(e);
  const id = "dc:31337:" + contract + ":" + owner + ":1";
  const key = id + ":" + e.transaction.hash.toHexString() + ":1";
  assert.fieldEquals("FindingVersion", key, "actor", verifier);
  assert.fieldEquals("FindingVersion", key, "eventType", "VERIFIED");
  const cancel = changetype<VerificationCancelled>(eventAt(2));
  handleVerificationCancelled(cancel);
  const cancelled = id + ":" + cancel.transaction.hash.toHexString() + ":2";
  assert.fieldEquals(
    "FindingVersion",
    cancelled,
    "eventType",
    "VERIFICATION_CANCELLED",
  );
  assert.assertTrue(!FindingVersion.load(cancelled)!.isSet("actor"));
  assert.entityCount("FindingVersion", 3);
});
