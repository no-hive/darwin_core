# Darwin Score Module

The module connects Darwin Core Protocol to Score Storage. Each DAO executor
configures whether creating a journal record awards score and sets the amount.
The journal ID must match the DAO ID. Rules are disabled by default and affect
future records only; changing a rule does not alter previous awards.

The DAO executor in Score Storage must authorize this module for the DAO. The
journal executor must separately connect the module to the journal in Darwin
Core. Darwin Core resolves the same current executor through Score Storage.

The module reads its immutable administrator from Darwin Core at deployment. The initial Score Storage must match the registry. To switch stores, the main DAO timelock calls `updateScoreStorage(newAddress)` on the registry first and then on each DarwinScoreModule, preferably in one batch. Each emits `ScoreStorageUpdated`. While addresses differ, rule changes and enabled awards revert. Disabled rules still skip awards. Module addresses and rules survive the switch. Balances and permissions require separate migration in Score Storage.

When an enabled rule cannot update Score Storage, record creation reverts. The
journal executor can disconnect or replace the module. The module and Score
Storage remain prototypes and require review before production use.
