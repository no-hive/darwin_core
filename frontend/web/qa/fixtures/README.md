# Published-content QA snapshot

`published.json` contains public published Sanity articles exported for repeatable
code checks. It contains no tokens or draft content. It is not production content.
Social media caches are omitted so QA can render the branded fallback offline.

Refresh intentionally after a normal successful Sanity fetch: copy
`.migration/content/published.json` here, set each article's `socialMedia` to null,
and review the text, IDs, links and licenses before committing. Keep
`perspective: published`. Production builds always fetch Sanity; only CI builds
with both `CI=true` and `DWC_CI_SNAPSHOT=true` may consume this fixture.
