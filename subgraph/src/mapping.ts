// Architecture placeholder: implement with generated graph-ts contract types.
// RecordUpdated currently creates a complete initial record snapshot. Build its
// canonical ID from chain ID, event.address, owner and ticker; use transaction
// hash plus log index for the version ID. Preserve block and transaction context.
// RecordVerified and VerificationCancelled are partial changes: load the prior
// finding, retain unchanged fields and create a new snapshot in canonical order.
// Define behavior for missing prior state explicitly; never invent historical data
// or query another contract. Graph Node rolls changes back during chain reorganizations.
// Verify these assumptions against the deployed ABI and source before implementation.
