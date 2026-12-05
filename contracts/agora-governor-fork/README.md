# Agora Governor MVP

This directory contains the Agora Governor core, its hook interface and
library, and the OpenZeppelin contracts needed by the governor and its tests.
The source governor is unchanged; the tests use a zero-address hook and a
mock voting token. Middleware and optional voting modules are not included.

The governor uses an `IVotes` voting source and a `TimelockController`.
Score Storage integration and its voting adapter are not implemented yet.
See [UPSTREAM.md](UPSTREAM.md) for provenance and dependency revisions.

Run the tests with `forge test` from this directory.
