// Define DarwinCoreError and explicit INVALID_INPUT, NETWORK_ERROR, TIMEOUT,
// HTTP_ERROR, GRAPHQL_ERROR, INVALID_RESPONSE and INDEXING_ERROR codes.
// Treat partial GraphQL responses with errors as failures; do not mask them as
// empty results. Redact endpoint credentials from errors and logs. No retries,
// caching or fallback are planned for the MVP.
