# Application interface redesign

Updated 2026-12-03. This document describes the agreed visual prototype integrated into the existing application source. The application remains a demonstration; this change does not introduce production data services.

## Data boundaries

- Published articles continue to come from the existing Sanity production dataset through the normal build. Sanity configuration, schemas, Studio, credentials and publishing delivery are unchanged.
- Main intentionally displays twelve demonstration activity types, including articles, findings, verification, voting, membership, rules, announcements and research. Their links use available sample content. These examples remain in the repository and appear after a normal build.
- Findings, profiles, groups, proposals and research retain the existing local prototype repository and browser persistence. Demo mutations do not publish to Sanity or a backend.
- Scientific identifiers and internal relationships are retained. Short hexadecimal finding aliases are for the demonstration interface, not a new production identifier allocation service. Existing finding routes remain available. New locally created findings use the existing viewer route with a short identifier so that reloads and new tabs do not require an unbuilt static page.

## Implemented interface

- Main is a researcher action feed with structured events and a persistent Filters panel. Group selection is a checkbox dropdown with a selected count; sorting and period controls are in the same panel.
- Search retains the original hero and selects one category at a time. Findings, profiles, groups and research have separate advanced conditions and column configurations. Common conditions survive category changes. Advanced filters start collapsed and apply through an explicit action. Date semantics are explained for each category.
- The catalogue uses configurable columns, sorting, horizontal scrolling and pagination at 25, 50 or 100 rows. Export appears only with results and includes a download icon. CSV export remains a planned feature, not an implemented download.
- Tables have a visible grid, square corners, consistent headers, numeric alignment, triangular sorting indicators and row hover feedback. Rows remain passive for text selection. An empty-headed first column opens an object in a new tab; named links support ordinary navigation.
- Identifiers are inverted blocks with an integrated copy icon and a checkmark after copying. There is no visible copied label. Copy errors retain an accessible fallback message.
- Findings show scientific fields as field/value tables, provenance, materials and verification context. Additional journals do not imply independent verification decisions absent from the model.
- Add Finding has a live prose publication preview and a constant Publish Finding action in the side panel. The extra navigation, Cancel and Research Project field are removed. Upload controls are structured and retain local preview behavior.
- Groups use a full-width sortable directory with membership, description, activity and finding counts. Recommendations open the group before joining. Internal pages use Group navigation and Related activities in one persistent side panel with an active section indicator. Duplicate horizontal navigation and the Rules history entry are removed.
- Rules, membership and voting use structured summaries and tables. Changed rules are emphasized, with unchanged values available on request. Existing permission and proposal mechanisms remain in the local model.
- Profiles use a resume-like layout with the avatar and activity web retained, tabular contributions and an edit gear aligned with the name. Extra catalogue/researcher shortcuts are removed.
- The existing green palette is retained. Components have square corners and fewer visual containers. Content edges and column gaps follow the navigation control dimensions, including the agreed one-pixel right-edge overlap. Side panels share the navigation visual vocabulary and sticky alignment.
- Shared project navigation has a compact themed launcher for About, App, Blog and Docs plus social icons. Placeholder social destinations remain disabled. Hover, focus, typography and borders follow the main navigation. Scrolling dismisses transient dropdowns. The footer is pure black.

## Scope and preservation

Changes are confined to App source, shared Web presentation/routing helpers, regression checks and this document. Repository layout, package manifests and lockfiles, CMS, backend and contracts are retained. The Web CI workflow now installs Python 3.12 and Pillow 13.0.0, matching the existing Tools workflow, because its responsive-media build otherwise fails on a clean GitHub runner. Shared navigation and the black footer intentionally affect pages outside App. Existing responsive About spacing is preserved using final cascade rules instead of forbidden important overrides.

## Validation

A fresh source copy passed `npm ci --no-audit --no-fund` and the normal Sanity/Astro/React `npm run build`. It generated 116 localized pages, including 46 article pages. `npm run check` reported zero findings across 5,034 local references. The main markup of all 70 non-App pages matched the pristine baseline build.

Catalogue filters, public identifiers, scientific tools and delivery state tests were exercised. The existing delivery responsive-image test fails on both the baseline and redesigned source because it treats a Sanity CDN URL as a local file. All other tests in that combined run passed. Server-rendered checks cover exclusive categories, advanced controls, table pagination, passive rows, external links, copy controls and success feedback. A DOM integration check hydrates every generated App route without recovery; existing class-attribute serialization warnings also occur on the baseline and are explicitly distinguished from runtime errors.

The full legacy `npm run verify` is not green on the baseline. Its old fixtures include missing dialog APIs, removed routes/markup and stale content counts. The legacy React regression suite also has a missing path import. These are recorded limitations, not claimed passes. New checks do not replace a complete visual, mobile, accessibility or production integration acceptance review.

## Reproduce

Use a Node version supported by `frontend/web/package.json`, then run from `frontend/web`:

```sh
python -m pip install Pillow==13.0.0
npm ci --no-audit --no-fund
npm run build
npm run check
node --test qa/catalog-v2-local.test.mjs qa/public-identifiers-local.test.mjs qa/tools-regression.test.mjs qa/redesign-hydration.test.mjs
node start-local.mjs
```

Open the local URL printed by the server. Demo application data is kept in the browser; uploaded image previews remain local and reset on reload. Advanced export formats, backend search, batch verification execution and production identifiers remain future work.
