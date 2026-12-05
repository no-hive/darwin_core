# Darwin Score Module

The module connects Darwin Core Protocol to Score Storage. Each DAO executor
configures whether creating a journal record awards score and sets the amount.
The journal ID must match the DAO ID. Rules are disabled by default and affect
future records only; changing a rule does not alter previous awards.

The DAO executor in Score Storage must authorize this module for the DAO. The
journal executor must separately connect the module to the journal in Darwin
Core. The intended setup uses the same DAO executor for both roles.

When an enabled rule cannot update Score Storage, record creation reverts. The
journal executor can disconnect or replace the module. The module and Score
Storage remain prototypes and require review before production use.
