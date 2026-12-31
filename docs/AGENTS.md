# Instructions for agents working on documentation

These instructions apply to changes in `docs/`, including its MDX pages, configuration and diagrams. Keep this file for documentation-specific guidance; add future rules under a relevant heading. Follow the user's instructions and any applicable repository-wide instructions as well.

## Diagrams

- When a diagram helps explain a concept or process, use the existing documentation diagrams as the visual reference. Start with `diagrams/system.svg` and `diagrams/system-light.svg`; `architecture.mdx` shows how they are embedded. Do not add diagrams merely for decoration.
- Use the same restrained scientific style: a rounded canvas with a subtle dot grid, a short heading and small DCP identifier, simple rounded panels, compact labels, line icons and clear directional arrows. Keep the layout readable and give each diagram one clear purpose.
- Follow the existing blue-led palette on a dark or light neutral background. Use secondary accents sparingly to distinguish roles or branches, as in the reference diagrams. Avoid gradients, decorative effects and unrelated visual styles.
- Provide matching dark and light SVGs in `diagrams/`, using `<name>.svg` for dark and `<name>-light.svg` for light. Keep their content and layout consistent, but choose colors separately so text, lines and accents remain legible in each theme. Reuse the reference SVGs' colors and conventions where appropriate.
- Embed both versions in MDX using the existing theme classes: `block dark:hidden` for light and `hidden dark:block` for dark. Give both images the same meaningful `alt` text describing the relationship or process, not just the title. Do not rely on color alone to convey meaning.
- Check the diagram against the actual implementation and surrounding text. Distinguish current behavior from planned ideas, and avoid implying guarantees the project does not provide. Inspect both themes at desktop and mobile widths; check labels, arrows, contrast and any clipping. Validate the documentation after changing MDX or configuration.

## Terminology

- Use **observation** for a recorded observation, **group** for the people organized around shared work, and **group journal** for observations submitted to that group. Use **standalone observation** and **journal observation** to distinguish submission modes. Explain DAO as the governance mechanism behind a group when relevant. Avoid “community journal” as a feature name. See `registry.mdx` for the full definitions.

## API documentation

- Keep `api-reference.mdx` generated with `npm run docs:generate` in `sdk/`; edit
  entity descriptions in `subgraph/schema.graphql` and the reviewed supported
  surface in `subgraph/query-contract.graphql`, then regenerate. Do not describe
  the reviewed fixture as a full deployed Graph Node introspection schema.
- Run SDK tests after changing SDK/GraphQL examples. They validate GraphQL
  operations and compile the TypeScript guide against the exported SDK.
- Describe the v1 source and first-deployment requirements. Do not add obsolete
  URL aliases, earlier deployment assumptions or development-version history.
  Use actual ABI and SDK identifiers such as Finding/getFinding in examples.

## Future documentation rules

Add further guidance here as the project develops, grouped by topic. Keep instructions specific to documentation work and update them when the documentation's conventions change.
