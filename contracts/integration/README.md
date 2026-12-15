# Contract integration architecture

This Foundry package will exercise Darwin Core Protocol, Darwin Score Module,
Score Storage as a Service (SSAAS), and the Agora Governor together. The
tests run against the actual protocol, score module, and Score Storage. The
deployment script remains a placeholder.

## Coverage

- `test/ObservationFlow.t.sol`: journal submission, executor verification, module replacement and score updates.
- `test/GovernanceFlow.t.sol`: historical voting power preparation from observations.
- `test/DaoRecognition.t.sol`: recognition paths, cycles, weights, and snapshots.
- `test/DaoFork.t.sol`: forked scores, configuration, and independent branches.
- `test/Security.t.sol`: access control and cross-contract abuse scenarios.
- `test/SystemInvariant.t.sol`: stateful fuzzing and system-wide invariants.
- `test/GasBenchmarks.t.sol`: gas measurements across realistic system sizes.
- `script/DeployLocal.s.sol`: placeholder for local deployment.

Integration tests should use real contracts once they are implemented. Any
temporary mocks should be identified and replaced when their real counterparts
are available. A separate network deployment workflow can be designed when
deployment parameters, permissions, and target networks are defined.

The integration compiler and EVM settings must be checked against every
component before deploying. Main Protocol currently uses
Solidity 0.8.39; the retained Agora Governor uses 0.8.29 and targets Cancun.
The package's compiler setting is provisional and does not establish
cross-contract compatibility or choose a production EVM target.

Run `forge test` for the implemented scenarios, including stateful invariant
testing. The governance test covers snapshot preparation only: an end-to-end
proposal, vote, and timelock execution test remains blocked on integrating
Agora Governor with Score Storage. `test/GasBenchmarks.t.sol` logs a snapshot
batch measurement for ten participants; it is not a production gas assessment.
