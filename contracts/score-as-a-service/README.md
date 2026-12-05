# Score Storage as a Service

Score Storage maintains DAO-scoped module contributions, weighted recognition
between DAOs, delegation checkpoints, batched voting snapshots, and
permissionless forks. A DAO executor manages its modules and connections.

Each participant can delegate their entire score to one address per DAO.
Participants vote for themselves by default and can restore self-delegation by
delegating to their own address. Delegation is not transitive. Forks inherit
score but not delegation choices.

Recognition sums all permitted paths, stops when a path repeats a DAO, and is
limited to three links. Each DAO can register up to eight distinct source DAOs
over its lifetime; disabling a connection does not free its historical slot.
Weights range from zero to 100% and round down at each connection. Fork
ancestry is limited to three generations.

Forks inherit their parent's score at a finalized historical snapshot. Their
connections count changes relative to the end of the block in which each
connection was configured. Updating or re-enabling a fork connection resets
that baseline; disabling it removes its contribution. Contributions from a
revoked module remain in storage, but the module cannot update them.

Voting and total-score snapshots are computed together in permissionless batches
using the global participant registry and delegation history at the snapshot
block. Results are readable only after the snapshot is finalized. Because anyone can create a DAO
and register participants, the registry can grow without bound. Large graphs,
fork chains, and registries can make score reads or snapshot completion too
expensive; the current implementation has no mitigation for that denial of
service risk. It is a prototype and requires further design, gas analysis, and
security review before governance or production use. Voting integration with
Agora is not implemented.

For Governor integration, the intended snapshot is the proposal's timepoint
(`clock() + votingDelay()`), as in OpenZeppelin Governor. Score changes through
the end of that block are included; later changes are not. Batch computation
can begin only once the snapshot block is in the past. The eventual integration
must handle the period before the total-score snapshot is finalized.

Run `forge test` to compile and test this project.
