# Darwin Core Protocol

The registry is a single non-upgradeable contract. Each successful call assigns a new ticker to the caller, starting at 1 per author. The observation cannot be edited, deleted or moved to another journal. The contract stores its current verification status. Replay events from deployment for the full history.

```solidity
createRecord(bytes8 journalId, bool journalEnabled, string name, bool confidence,
    uint8 recordType, string IPFSLink, uint64 dateAndTime, int32 latitudeE6,
    int32 longitudeE6, uint16 quantity, uint8 method)
```

Every record starts unverified. The creation event retains the name `RecordUpdated` and inserts `journalEnabled` after `journalId`. The event's final `verified` value is always false.

- With `journalEnabled=false`, any supplied ID becomes zero. Creation skips both external services and neither verification action is available.
- With `journalEnabled=true`, any author can submit to any existing DAO. The journal ID equals its DAO ID. Submission implies no endorsement. Score Storage must return a nonzero executor through `getDaoExecutor`.
- Only that DAO's current executor can call `verify(owner, ticker)` or `cancelVerification(owner, ticker)`. Rotation takes effect immediately, including for earlier records. `RecordVerified` identifies the executor and `VerificationCancelled` records a reversal. An executor address alone does not prove a vote took place.

Use WGS 84 (EPSG:4326) in millionths of a degree. Latitude ranges from −90,000,000 to 90,000,000 and longitude from −180,000,000 to 180,000,000 inclusive. Observation time is Unix seconds UTC from zero through the creation block timestamp inclusive. A range check cannot detect every unit error.

## Administration and scoring

The constructor takes the immutable administrator (the main DAO timelock) followed by the Score Storage contract. Only the administrator can call `updateScoreStorage(address)`. This role grants no journal privileges. `ScoreStorageUpdated` reports the previous and new addresses. A code check cannot establish compatibility. Before switching, compare all DAO IDs, executors and balances, check module authorizations and test existing records against the replacement.

Each DAO executor can call `updateJournalScoreModule(journalId, module)` with a contract or zero to disconnect. Authorize the module in Score Storage and configure its rule separately. A failed callback rolls back the entire creation. Disconnecting leaves previous awards intact.

The module reads its immutable administrator from Darwin Core at deployment. The initial Score Storage must match the registry. To switch stores, the main DAO timelock calls `updateScoreStorage(newAddress)` on the registry first and then on each DarwinScoreModule, preferably in one batch. Each emits `ScoreStorageUpdated`. While addresses differ, rule changes and enabled awards revert. Disabled rules still skip awards. Module addresses and rules survive the switch. Balances and permissions require separate migration in Score Storage.

## Local checks and deployment

Run `forge fmt --check`, `forge build` and `forge test` here. Set `DARWIN_ADMINISTRATOR` to the protocol timelock and `SCORE_STORAGE_ADDRESS` to an already deployed Score Storage. Verify both on the intended network before running the deployment simulation.

```sh
forge script script/DeployDarwinCoreProtocol.s.sol:DeployDarwinCoreProtocol --rpc-url "$RPC_URL"
```

Record the actual registry address and deployment block for the Subgraph. Older deployments retain their own ABI and data. This source change performs no migration.
