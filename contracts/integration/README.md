# Contract integration architecture

This Foundry package will exercise Darwin Core Protocol, Darwin Score Module,
Score Storage as a Service (SSAAS), and the Agora Governor together. The
tests run against the actual protocol, score module, and Score Storage. The group deployment path uses the browser and compiled Group constructor.

## Coverage

- `test/ObservationFlow.t.sol`: journal submission, executor verification, module replacement and score updates.
- `test/GovernanceFlow.t.sol`: historical voting power preparation from observations.
- `test/DaoRecognition.t.sol`: recognition paths, cycles, weights, and snapshots.
- `test/DaoFork.t.sol`: forked scores, configuration, and independent branches.
- `test/Security.t.sol`: access control and cross-contract abuse scenarios.
- `test/SystemInvariant.t.sol`: stateful fuzzing and system-wide invariants.
- `test/GasBenchmarks.t.sol`: gas measurements across realistic system sizes.
- `test/Group.t.sol` exercises Agora, wallet rotation, voting and timelock execution.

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
testing. The governance test covers snapshot preparation only: the separate Group test executes an award change after a delayed snapshot. `test/GasBenchmarks.t.sol` logs a snapshot
batch measurement for ten participants; it is not a production gas assessment.

## Create a local group

Use Node 24, Foundry 1.10.1 and the [site prerequisites](../../frontend/web/README-LOCAL.md). Start a dedicated `anvil --silent --port 18545` on loopback. In another terminal, from frontend/web, run

```sh
npm ci
npm run build
node scripts/local-groups.mjs
node qa/serve.mjs
```

The setup script deploys a fresh registry, storage, protocol and module on Anvil. Account zero is the local protocol administrator. Rerunning starts a new namespace. Open http://127.0.0.1:4173/en/app/groups/ with a funded development wallet on chain 31337. Use Create Group to register a nickname, transfer an account or add registered founders by exact nickname. The demo directory stays separate. Only the creator's browser keeps a list of deployment receipts. Run `node qa/groups-anvil.mjs` with Chromium and a disposable Anvil for an automated browser check.

CI builds `out/group.json` from repository sources with `node contracts/integration/prepare-group.mjs` from the root. It archives the ABI, creation bytecode and checksum under the commit SHA and includes the file in the web build. For a configured build set DWC_GROUP_NETWORK to a public JSON file with chainId (integer), registry and moduleAddress (addresses). This file is published verbatim. A configured build recompiles before packaging. The browser checks the checksum and sends one deployment transaction. Serve both files from a trusted origin. Updating the artifact affects new groups only.

Each founder gets one score. The constructor revokes setup scoring, assigns Governor roles and hands DAO execution to the group's timelock. The timelock can update the group profile. The adapter reads delegated votes from the original Score Storage address. Replacing that address in Darwin Core does not migrate voting.

Proposals have zero threshold, a one-block delay and a 50% quorum rounded down. After the snapshot block anyone can start and process Score Storage batches, then call GroupGovernor.activate(proposalId). Voting waits indefinitely for activation and lasts 21,600 blocks. Queue a successful proposal and execute after 24 hours. These operations currently require contract tooling. Permissionless unverified submissions earn one point each and can inflate voting weight. Use this policy only for local experiments.

## Compiler profiles and gas

Solc 0.8.39, optimizer enabled. Legacy compilation failed at the registry record initializer with stack too deep for runs 1, 200, 800 and 1,000,000. The combined project uses IR. The default profile builds shared services at 800 runs. The group profile builds the contracts deployed per group at 1 run. The independent Agora package retains its original compiler and settings.

| IR runs | Group creation bytes before arguments | Governor runtime bytes | Deploy two founders | Vote via account | Repeat journal record | Snapshot of ten |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 36759 | 19696 | 7495814 | 102666 | 223505 | 446961 |
| 50 | 37046 | 19918 | 7555811 | 102523 | 223389 | 446900 |
| 200 | 37237 | 20017 | 7596618 | 102358 | 223329 | 446894 |
| 800 | 37754 | 20443 | 7705149 | 102316 | 222941 | 446612 |

Each row compiles the entire fixture with one setting. Gas figures measure internal calls with warmed state and exclude transaction overhead. They are comparative samples. The million-run build produced 26839 bytes of Governor runtime and fails the deployment size requirement. The site build checks creation and runtime sizes, and the browser checks creation size again with constructor arguments.

Reproduce a row from this directory with the desired run count.

```sh
FOUNDRY_OPTIMIZER_RUNS=200 forge test --match-path 'test/{Group,GasBenchmarks}.t.sol' -vv
node prepare-group.mjs
```

The second command builds the selected group profile. Keep the profile and source revision with deployment receipts. Foundry Solar can report inherited Agora lint errors after successful solc compilation. The group artifact build skips Solar while retaining compiler and size checks.
