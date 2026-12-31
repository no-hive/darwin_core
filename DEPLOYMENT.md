# Website delivery

## Ownership

Cloudflare's existing GitHub integration is the only production website publisher.
Contributor branch or fork → PR to `staging` → reviewed PR to `main` → Cloudflare
build and publish. GitHub Actions runs checks only; do not add a second Wrangler
production deploy or require `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` in Actions.
Mintlify publishes `docs/` through its own GitHub integration.

## Cloudflare configuration to retain

- Production branch: `main`.
- Website package: `frontend/web/`. Keep the monorepo available to the build;
  it imports `frontend/app/` and may prepare `contracts/integration/` artifacts.
- Install: `npm ci` in the website package. Use Node 24 and Python with Pillow
  13.0.0, matching CI. Preserve any current Foundry/group preparation settings.
- Build: `npm run build` in `frontend/web/`. The generated assets are `dist/`;
  the Worker entry point and asset binding are in `frontend/web/wrangler.jsonc`.
- Preserve the existing provider-managed deployment command and authorization.
  Do not replace the connected project with a new GitHub Actions publisher.
- Do not set `DWC_CI_SNAPSHOT` in Cloudflare: production must fetch Sanity.
- If `DWC_INCLUDE_GROUP=true`, prepare `contracts/integration/out/group.json`
  before the website build using `node ../../contracts/integration/prepare-group.mjs`.

These are repository requirements, not confirmation of current Cloudflare UI
settings. Review those settings in the existing project before changing them.

## Published Sanity content

GitHub commits trigger Cloudflare builds. A Sanity publish without a Git change
needs its own trigger. In the existing Cloudflare project's build integration,
configure the supported build trigger/webhook, then connect Sanity's published
post create/update/delete events to it. Keep any trigger URL private in provider
settings; do not commit it. If this trigger is not configured, manually rebuild
the current `main` in Cloudflare after publishing, editing or withdrawing a post.

`editorial.yml` is read-only. Set `DWC_EDITORIAL_CHECK_ENABLED=true` as a GitHub
repository variable after the content trigger is configured to enable hourly
comparison of Sanity with live `/publication.json`. A mismatch reports an error;
it does not publish. A private Sanity dataset may require the existing read token.
No Cloudflare API secrets are involved.

## Verify and roll back

1. Before merge, require `CI result`. A green check confirms repository QA,
   not a Cloudflare deployment.
2. Check the deployment associated with the exact `main` commit in Cloudflare.
3. Fetch `/build-info.json` on the live origin and compare `commit` to that SHA.
   `content` must be `sanity`, never `qa-snapshot`. Check the affected routes;
   `/publication.json` identifies the published article set.
4. For a code rollback, revert the release with a reviewed scoped commit through
   `staging` → `main`. Cloudflare publishes that revision automatically.
5. For an urgent outage, use the existing project's last successful deployment
   rollback, then reconcile the repository through a normal revert PR. Sanity
   content is versioned separately: a code revert does not restore deleted posts.
6. After each main/release merge, merge `main` back into `staging`. Do not force
   push either branch. Delete merged temporary branches; retain both permanent ones.
