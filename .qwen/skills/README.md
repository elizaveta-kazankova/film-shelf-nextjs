# Feature-development skills (film-shelf-nextjs)

Eight command-skills in four pairs — a cheap `-plan` planner that writes only a reviewable
prompt, and the full skill that builds from it:

| Pair | Planner (no code) | Builder |
| --- | --- | --- |
| Screen UI | `/ui-feature-plan` — description → design brief + prompt | `/ui-feature` — layout with mocks, tokens, rendered check |
| Reusable component | `/ui-component-plan` — description → variant matrix + token map | `/ui-component` — one Mantine component, states as pseudo-classes |
| Logic wiring | `/feature-logic-plan` — domain tracing against the Neon contract | `/feature-logic` — RTK Query/forms/mutations into an existing screen |
| Whole feature | `/feature-plan` — merged plan, staged for large features | `/feature` — `/ui-feature` + `/feature-logic` back-to-back + scenario walk |

## Project stack and conventions

- **No Figma.** The design is devised on the fly from the description + the evolving
  design system (`src/shared/ui/styles/_variables.scss` + Mantine `theme.tsx`). The
  `-plan` skills write the devised design into the prompt as a design brief; the builders
  treat the brief + design system as the source of truth. Region census / structure
  manifest / variant-set discipline enforce completeness against the brief.
- **No backend repo.** Neon is treated as an **external API**: Data API / Functions are
  the contract (in-repo schema/OpenAPI/`neon.ts` artifacts, or the live branch via Neon
  MCP/CLI). Never invent a route — ask. Public pages read server-side via `fetch`
  (optionally seeding RTK Query); private data is RTK Query only; mutations use tag
  invalidation (+ `router.refresh()` for public RSC data). TMDB stays behind a server
  proxy.
- **No monorepo.** Single Next.js App Router repo with **Feature-Sliced Design**:
  `app/` (thin routes) → `src/pages` → `src/widgets` → `src/features` → `src/entities` →
  `src/shared`. Import only downward; same-layer slices never import each other.
- **Mantine + SCSS modules + CSS-variable tokens.** Token discipline, component shapes,
  the `vars`/`styles` inline-style trap and root-class rules apply to every style written.
- **Icons are generated into the sprite** (`public/icons.svg`, `<symbol>`/`<use>`) in a
  consistent style. No duplicate glyphs: read the full `IconName` union by meaning and
  appearance before adding one; report every generated glyph.
- **Data libraries:** the entity-api factory is **local code** inspired by
  `RonasIT/rtkq-entity-api` / `RonasIT/axios-api-client` — those packages are not
  dependencies. Transport is RTK Query `fetchBaseQuery`. Redux slices/listeners allowed;
  URL filter state stays in searchParams.
- **Forms:** react-hook-form + Yup; schema classes with static `validationSchema(t)`
  taking the next-intl translator.
- **i18n:** next-intl with a single locale (`en`) — slice namespaces in `messages/en.json`,
  nested sub-component keys, `BUTTON_`/`LINK_`/`TEXT_` prefixes, `Shared` for cross-cutting
  strings. No inline literals in JSX.
- **Project policy woven in:** `AGENTS.md` rules, `GLOSSARY.md` naming, `npm run check` as
  the only gate, `features.json` scenarios as acceptance (walk end to end before
  `passes: true`), CI-without-secrets constraints, Next.js docs in
  `node_modules/next/dist/docs/`.
- **Rendered check:** no guaranteed browser automation under Qwen Code — dev-server curl
  smoke check by the agent, visual + 375px sweep by browser tool if available, else handed
  to the user and flagged *pending*. Never silently skipped.

## Typical flow

1. Pick a `features.json` scenario whose `dependsOn` entries pass.
2. `/feature-plan <scenario id or description>` → review the prompt(s) (design brief,
   domain map, stages).
3. Run the emitted `/feature` block(s) one at a time; review each result.
4. `npm run check` + full scenario walk → `passes: true` in the same commit.

Smaller tasks skip the merged pair: `/ui-feature-plan` → `/ui-feature` for layout only,
`/feature-logic-plan` → `/feature-logic` for wiring an existing screen,
`/ui-component-plan` → `/ui-component` for one primitive.

Skills are picked up by Qwen Code from `.qwen/skills/` after a session restart.
