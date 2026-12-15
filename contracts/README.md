# Contracts

This directory contains independent Foundry projects. Each project has its own
dependencies, build output, tests, and Conventional Commit scope.

| Directory | Commit scope | Purpose |
| --- | --- | --- |
| `score-as-a-service/` | `score-as-a-service` | Score-as-a-Service contracts. |
| `main-protocol/` | `main-protocol` | Darwin Core Protocol contracts. |
| `wallets/` | `repo` | Named smart accounts and wallet rotation. |
| `integration/` | `repo` | Cross-contract tests. |
| `darwin-score-module/` | `repo` | Optional awards per journal. |
| `agora-governor-fork/` | `agora-governor-fork` | Agora Governor fork and adaptations. |

Run Foundry commands from the module directory, for example:

```sh
cd contracts/main-protocol
forge build
forge test
```
