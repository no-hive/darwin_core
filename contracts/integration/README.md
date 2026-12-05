# Contract integration architecture

This Foundry package will exercise Darwin Core Protocol, Darwin Score Module,
Score Storage as a Service (SSAAS), and the Agora Governor together. The files
in `test` and `script` are placeholders: they describe intended behavior but
do not yet execute integration tests or deploy a system.

## Planned layout

- `test/ObservationFlow.t.sol`: observation, verification, and score updates.
- `test/GovernanceFlow.t.sol`: proposals, snapshots, voting, and timelock execution.
- `test/DaoRecognition.t.sol`: recognition paths, cycles, weights, and snapshots.
- `test/DaoFork.t.sol`: forked scores, configuration, and independent branches.
- `test/Security.t.sol`: access control and cross-contract abuse scenarios.
- `test/SystemInvariant.t.sol`: stateful fuzzing and system-wide invariants.
- `test/GasBenchmarks.t.sol`: gas measurements across realistic system sizes.
- `script/DeployLocal.s.sol`: local deployment and configuration for development.

Integration tests should use real contracts once they are implemented. Any
temporary mocks should be identified and replaced when their real counterparts
are available. A separate network deployment workflow can be designed when
deployment parameters, permissions, and target networks are defined.

The integration compiler and EVM settings must be checked against every
component before the contracts are connected. Main Protocol currently uses
Solidity 0.8.39; the retained Agora Governor uses 0.8.29 and targets Cancun.
The package's compiler setting is provisional and does not establish
cross-contract compatibility or choose a production EVM target.

Run `forge build` to check the placeholders. `forge test` cannot validate
integration behavior until actual tests are implemented.
