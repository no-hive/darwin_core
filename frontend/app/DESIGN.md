# App design system

The App is a dark scientific workspace. Its visual tokens and component states live in `src/design-system.css`; `src/layout.css` contains page geometry and responsive layout. Mantine's palette is configured in `src/AppFrame.tsx` and should stay aligned with the CSS tokens.

- **Canvas and surfaces:** near-black canvas (`#0b0e0c`), graphite panels (`#151a17`) and raised headers and controls (`#202722`). Use square corners and a quiet `#46544a` outline.
- **Text:** Work Sans, warm white for primary content and muted grey-green for supporting information. Use a clear heading hierarchy and preserve scientific names as authored.
- **Accent:** `#a8e86a` for the main action, selected borders and focus; softer green for links and inline highlights. Primary buttons are solid green with dark text. Secondary actions are outlined, while low-priority actions are transparent.
- **Fields and chips:** dark fields with a visible border; chips are raised graphite and turn muted green with a lime outline when selected. Keyboard focus uses a separate visible lime outline.
- **Tables and lists:** raised table headers, dark data cells, fine borders and a lighter graphite hover. Activity rows use the same hover surface and a green left indicator.
- **Motion:** use short colour transitions for interactive states, respecting reduced-motion preferences.

Keep design decisions in the shared system instead of adding per-page palettes. Page-specific CSS should describe layout or truly unique presentation only. Controls retain their semantic states and disabled behavior.
