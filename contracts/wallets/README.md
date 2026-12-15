# Darwin accounts

Run `forge test` here. Each AccountRegistry is a separate namespace. Register 3–32 lowercase ASCII letters, digits or underscores. Names are public and permanent, one per active controlling wallet. Registration order determines ownership.

Resolve a nickname with `accountAddress(keccak256(bytes(name)))`. Use this permanent DarwinAccount address for initial score, votes and observations. The controller calls `execute(target, data)` on that account. Direct wallet calls stay attributed to the wallet. The account supports contract calls without native value.

The controller calls `requestWalletChange(name, newWallet)`. It can replace or cancel the request before acceptance. The destination must still be free when it calls `acceptWalletChange(name)`. Control of the entire account passes immediately, including its existing rights. Losing the old key before requesting transfer has no recovery path.
