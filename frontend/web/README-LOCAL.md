# Darwin Core Protocol — local development

Install the Node.js version specified in `package.json` and Python 3 with Pillow. Then run these commands from `frontend/web`:

```sh
npm ci
npm run build
node start-local.mjs
```

The build fetches published articles and images from Sanity (`0ypa3y83`, `production`) and requires network access. The output is in `frontend/web/dist/`; the local server runs at `http://127.0.0.1:4173/`.

A Studio edit reaches the static site after a rebuild and deployment. See Editorial delivery below.

## Editorial delivery

Run npm run dev in frontend/studio to edit post documents. The production build reads published, due posts. Drafts and future releases stay out of the site. Keep at least one published English post. Set DWC_PUBLIC_ORIGIN to a bare HTTPS origin for the entire build and checks. Explicit occurrence IDs are preserved. Missing IDs on local examples use an application-specific identifier derived from the record ID. Keep any previously exported identifier when importing records.

Use node start-local.mjs after npm run build for HTTP redirects, Markdown negotiation and preview checks. Deploy the Worker and assets together with wrangler.jsonc. Set its PUBLIC_ORIGIN variable to the build origin. Other hosts receive noindex. Static file hosting alone omits the HTTP behavior.

Cloudflare's existing GitHub integration publishes `main`; GitHub Actions does not deploy the website and needs no Cloudflare API secrets. Sanity edits require a Cloudflare rebuild through the existing provider integration. The optional `Editorial freshness` workflow only compares published content with live metadata. See [deployment and rollback](../../DEPLOYMENT.md) for the authoritative setup and trigger instructions.

The website's GraphQL SDK and Subgraph are separate read-only modules under `sdk/` and `subgraph/`. `backend/` and `frontend/api/` contain a retained Sites-only server-mode prototype; they are not connected to the current Cloudflare Worker. See [backend status](backend/README.md) before changing that code.

### Newsletter subscriptions

Newsletter signup areas on the homepage and Vision page use a Beehiiv embed. See [NEWSLETTER_SETUP.md](../../NEWSLETTER_SETUP.md) for the connection point.
