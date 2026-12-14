// Planned mapping tests (using a compatible pinned Matchstick toolchain):
// - A creation event produces one finding and an initial full snapshot.
// - Verification and cancellation preserve other fields and add ordered snapshots.
// - Distinct owners with the same ticker and distinct deployments never collide.
// - Snapshot IDs and provenance use the transaction, log and block metadata.
// - Missing prior state is handled explicitly without inventing historical values.
// General record updates and the proposed create-plus-two-updates scenario require
// a contract that actually supports them; do not assume current updateRecord does.
