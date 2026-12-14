// Centralize conversion from validated GraphQL results to SDK public types.
// Confirm coordinate scale and timestamp units before conversion; preserve large
// integers, numeric categories and IPFS links without fetching linked content.
// Reject invalid or incomplete data rather than silently correcting it.
