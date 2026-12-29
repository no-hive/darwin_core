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

The optional Editorial release workflow polls Sanity every 15 minutes on the default branch. GitHub may delay scheduled runs. Enable the DWC_PUBLISH_ENABLED repository variable only after choosing this workflow as the sole production publisher. Configure DWC_PUBLIC_ORIGIN and production secrets CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for the darwin-core Worker, plus SANITY_API_READ_TOKEN for private datasets. Confirm the target in wrangler.jsonc before enabling. Do not run a second deploy hook or the legacy queue alongside it.

Start the first manual run with bootstrap enabled only if publication.json has never existed. Later runs preserve previous slug redirects by document identity. A withdrawal removes the page and its aliases. Unchanged schedules skip rendering. Manual runs force a fresh build for template changes or retries. Review failures in Actions. Failed checks before deploy leave the current release intact. For a failed live check inspect the Worker version and roll back through Cloudflare if needed. Rehearse create, edit, rename, scheduled publication and withdrawal in an isolated dataset and Worker before production.

### Newsletter subscriptions

Newsletter signups use Resend Contacts and server-validated Cloudflare Turnstile. See [NEWSLETTER_SETUP.md](../../NEWSLETTER_SETUP.md) for the required secrets, public site key and local testing. The forms fail closed until configured.
