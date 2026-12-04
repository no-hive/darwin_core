# Cloudflare Workers deployment

The production site is built into `dist` by the repository's custom build pipeline.
`wrangler.jsonc` publishes that directory as static assets without framework auto-configuration.
The compatibility date is deliberately fixed; it does not need daily updates.

Connect `no-hive/darwin_core` in the existing `darwin-core` Worker's Settings > Build:

- Production branch: `main`
- Root directory: `frontend/web`
- Enable automatic production builds on pushes.
- Build command: `python -m pip install Pillow==13.0.0 && npm ci --no-audit --no-fund && npm run build`
- Deploy command: `npx wrangler deploy`

Repository configuration does not create the Git integration or its build triggers.
Keep that connection configured in Cloudflare Workers Builds.
After changing build settings, push a change under `frontend/web` to test the configured trigger. Check the new commit in the build history to confirm it ran.
Sanity articles are fetched during the build. Changes in Sanity alone require a separate build trigger.

To validate locally after building, run `npx wrangler deploy --dry-run`.
No `.assetsignore` is needed for the current static output: it contains no Worker entry point.
The optional examples under `cloudflare/` and `cms/delivery/` describe separate services
and are not used by this static site deployment.
