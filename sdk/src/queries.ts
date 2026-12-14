// Store read-only GraphQL operations for finding, filtered pages, history, a
// specific version and _meta status. Use variables, never interpolate input.
// Use stable ID cursors for finding pages, default 20, maximum 100; request one
// extra item to determine the next cursor. Pagination is not block-pinned in MVP.
// Confirm every operation and filter against the deployed generated schema.
