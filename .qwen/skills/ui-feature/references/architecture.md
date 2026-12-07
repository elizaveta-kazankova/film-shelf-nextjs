# Architecture — FSD placement, primitives, tokens, invariants

Stack: **single Next.js App Router repo (no monorepo, no Nx) + Feature-Sliced Design +
Mantine + SCSS modules + CSS-variable tokens + a generated sprite `Icon`**. There is no
Figma: the design source is the **design brief** produced by `/ui-feature-plan` (or agreed
in chat) plus the project's evolving design system (`references/design-system.md`).

Path alias: `@/*` → repo root (see `tsconfig.json`). FSD layers live under `src/`.

## Project rules that outrank this skill

- `AGENTS.md` is policy; `GLOSSARY.md` is the naming authority (film, review, shelf,
  profile, username, author, owner, status, rating, note — never movie/entry/collection…).
  Check every module, type, field and route name against it before creating files.
- `npm run check` (typecheck + lint + build) is the only gate. Never weaken lint to pass.
- Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` —
  this Next.js version may differ from your training data.
- CI has no secrets: the production build must succeed without Neon env. Keep
  request-time reads out of prerendering (`connection()` / `<Suspense>`), create external
  clients lazily, never at module scope.

## Scope of a `/ui-feature` run

Visual surface only. Mocked props, no RTK Query / slice / listener / store / submit / fetch.
The page composition takes props only from the route segment (params); mocks and no-op
handlers live as `const` inside the components that use them. Data wiring is `/feature-logic`.

## FSD layers and placement

Layers, top → bottom. **A module may import only from layers strictly below it.**
Slices on the same layer do not import each other (compose them one layer up).

| Layer | Path | What lives there |
| --- | --- | --- |
| app (routes) | `app/**/page.tsx`, `layout.tsx` | Thin route entries, providers, global styles. ≤30 lines per page, no logic, no mocks |
| pages | `src/pages/<page>/` | One screen's composition: region layout, page-local state orchestration |
| widgets | `src/widgets/<widget>/` | Large self-contained blocks reused across pages (header, shelf grid, stats block) |
| features | `src/features/<feature>/` | User actions with UI: add-review, sign-in, shelf-filters, edit-note |
| entities | `src/entities/<entity>/` | Domain nouns: film, review, user. Models, entity API, entity-level UI (film-card, review-row) |
| shared | `src/shared/` | ui-kit, styles, api client, store, lib, config. No domain knowledge |

Segments inside a slice: `ui/`, `model/`, `api/`, `lib/`, `config/` — created on demand,
never pre-created empty. Every slice has a public API `index.ts`; import slices only
through their barrel, never by deep path.

**Where a screen region goes (decide per region, in this order):**

1. Represents one domain noun (a film card, a review row, a user header) →
   `src/entities/<entity>/ui/<name>/`.
2. Is a user action (form, filter bar, add/edit/delete control, auth form) →
   `src/features/<feature>/ui/` (feature named for the action, kebab-case, glossary terms).
3. Is a large block reused by 2+ pages (site header, shelf grid with filters) →
   `src/widgets/<widget>/ui/`.
4. Everything else (page-specific hero, empty state, layout glue) stays inside
   `src/pages/<page>/ui/` — inline or as a local component of the page slice.

Chrome (site header / footer / nav shell) is a **widget** (`src/widgets/header/`), never
owned by a page or feature. A region dispositioned `chrome` belongs there.

**Inside a slice's `ui/`**: `<name>.tsx` (named export, PascalCase matching the folder) +
`<name>.module.scss` when it needs styles; sub-components get their own folder only per the
decomposition thresholds (`references/react-and-forms.md`). Helpers → the slice's `lib/`,
shared local types → `model/`. No deeper than one sub-component nesting level.

**Rule of two:** a component used by exactly one slice stays in that slice; promote it to
entities/widgets/shared only when a second consumer appears. `/ui-feature` may create a new
**shared/ui primitive** inside the run (see below); it never scaffolds another feature or
widget "for the future".

## Primitive sources (in this order)

1. `src/shared/ui` — internal primitives (`App*` / `Form*` / `Icon` / themed Mantine wrappers).
2. Raw `@mantine/core` layout & typography helpers (`Stack`, `Group`, `Flex`, `Grid`, `Box`,
   `Title`, `Text`, `Table`, `Badge`, …) used directly when no wrapper exists.
3. Existing entities/widgets/features barrels — reuse if they already exist; never create a
   sibling slice here.
4. `Icon` from `src/shared/ui` — UI glyphs from the generated sprite (`name` prop). Reuse a
   glyph already in `IconName`; a missing glyph is **generated into the sprite** per
   `references/icon-sprite.md` (this project owns and extends its sprite). Never fall
   back to `lucide-react` / `@tabler/icons-react`.
5. Images: film posters come from TMDB URLs at data-wiring time; in a UI-only run use
   `https://picsum.photos/<w>/<h>` or `https://placehold.co/<w>x<h>` at the right aspect in a
   real `next/image` slot (add the host to `remotePatterns` in `next.config.ts`). A brand
   asset reused by 2+ slices → `src/shared/ui/assets/`; a slice-local illustration → the
   slice's own `ui/assets/`. Never a blank box, never an invented brand SVG.

Never build a custom primitive when a Mantine component (or existing kit wrapper) covers it.
Variants come from Mantine `variant` / `size` / `color` + SCSS modifiers / theme `classNames`.

### Adding a new primitive to shared/ui (when reuse is expected)

1. `src/shared/ui/<name>/<name>.tsx` (+ `.module.scss`) — a thin wrapper around a
   `@mantine/core` primitive or a small composition + `theme.extend`; presentational, no
   domain logic.
2. Style with tokens from `_variables.scss` only.
3. Export from the `src/shared/ui` barrel; import into the slice — never inline it there.
4. Build the primitive **before** the screen; list it in the final note.

Heuristic: generic (no domain props, no entity name) and likely reused → shared/ui;
otherwise → the slice. If unsure, ask once before coding.

### Bootstrap (first UI run in a fresh repo)

If `src/shared/ui` does not exist yet, the first `/ui-feature` run scaffolds the minimum:
`styles/_variables.scss` (baseline tokens per `references/design-system.md`),
`styles/global.scss`, `theme.tsx` (+ `theme.module.scss` when styling via Styles API),
`icon/` + the sprite, `providers.tsx` (`MantineProvider` + `NextIntlClientProvider`), the
i18n wiring (`messages/en.json`, `getRequestConfig` with fixed `locale: 'en'`), and wires
them into `app/layout.tsx` (layer CSS, `ColorSchemeScript`, `mantineHtmlProps`).
Dependencies are added with `npm install` and named in the final note. Keep the bootstrap
minimal — only what this screen actually uses.

## Design tokens — mandatory pre-flight (before the first style)

**Every** color, font-size, spacing, radius, shadow must reference a token in
`src/shared/ui/styles/_variables.scss`. No hex / rgb / raw px unless you add the token first.

```
Q1. What property? color | background | border | text size | line-height | spacing | radius | shadow
Q2. Open _variables.scss, search :root. A --{name} matching the design intent?
    YES → var(--name) in SCSS, or the matching Mantine color name in props.
    NO  → STOP. Add the token per references/design-system.md first, then use it.
Q3. Which layer?
    theme.tsx / theme.module.scss → map CSS vars → Mantine colorsTuple + Styles API classNames
    slice SCSS                    → var(--*) in <name>.module.scss; Mantine color props for kit atoms
```

Token families (inspect the file — don't invent parallel names):

```
--brand-primary, --brand-primary-hover, --brand-secondary, …
--background-primary, --background-secondary, …
--text-primary, --text-secondary, --text-tertiary
--status-danger, --status-success, --status-warning
--font-size-h1 … --font-size-extra-small
--max-content-width, --screen-padding, --grid-gap, …
```

Mantine color props are registered in `theme.tsx` via `colorsTuple('var(--…)')`
(camelCase names: `color="brandPrimary"`, `c="textSecondary"`). SCSS breakpoint vars:
`$mobile: 767px`, `$tablet: 1023px`, `$small-desktop: 1199px`.

**Missing token:** derive the name from the design-system family it belongs to
(`--brand-tertiary`, `--status-warning`), add it under `:root`, wire into `theme.tsx`
`colorsTuple` if consumed as a Mantine `color` prop, then use it. Never a one-off hex.

## Where the stack's files live

| Concern | Path |
| --- | --- |
| CSS variables + SCSS breakpoint vars | `src/shared/ui/styles/_variables.scss` |
| Global base + utility classes (`.container`, …) | `src/shared/ui/styles/global.scss` |
| `createTheme` + Styles API defaults | `src/shared/ui/theme.tsx` + `theme.module.scss` |
| Primitives / Form* / Icon | `src/shared/ui/<name>/` |
| Icon sprite | `public/icons.svg` (see `references/icon-sprite.md`) |
| App entry: layer CSS + global + ColorSchemeScript | `app/layout.tsx` |
| App entry: `MantineProvider theme={theme}` + `NextIntlClientProvider` | `src/shared/ui/providers.tsx` (client) |
| i18n messages (single locale `en`) | `messages/en.json` + `getRequestConfig` (`i18n/request.ts`) |
| PostCSS (mantine preset) | repo-root `postcss.config.cjs` |

## i18n (next-intl, single locale)

The project uses **next-intl even though there is only one language (English)** — strings
never sit as literals in JSX. One locale, no `[locale]` route segment: `getRequestConfig`
returns a fixed `locale: 'en'` and the messages; `NextIntlClientProvider` wraps the app in
the client providers. Verify the wiring against the installed next-intl version's docs
before changing it.

- **Messages:** `messages/en.json`. One top-level namespace per slice, named after the
  slice in PascalCase (`AddReview`, `ProfilePage`, `ShelfGrid`). In the component:
  `const t = useTranslations('AddReview')`.
- **A sub-component with its own visible strings gets its own nested namespace under the
  slice's key — never flattened into the root.** A `ReviewCard` sub-component of
  `AddReview` keeps its keys under `AddReview.ReviewCard` (`t('ReviewCard.TEXT_TITLE')` or
  its own `useTranslations('AddReview.ReviewCard')` — one convention per slice). Only a
  single-use hook-less block that stays inline in the parent keeps its keys at the root.
- **Shared/cross-cutting strings** (validation messages, generic labels reused across
  slices) live under a `Shared` namespace, read via a separate
  `const tShared = useTranslations('Shared')` call — never folded into a slice's namespace.
- **Key prefixes are limited to exactly three: `BUTTON_` (action label), `LINK_`
  (navigable link text), `TEXT_` (everything else visible — titles, labels, placeholders,
  helper/error/toast copy, body text).** No `TITLE_`, `LABEL_`, `PLACEHOLDER_`, `ERROR_`…
  — a heading is `TEXT_TITLE`, a field label `TEXT_LABEL_EMAIL`, a toast `TEXT_TOAST_SAVED`.
- Every visible string goes through `useTranslations`. No inline literals in JSX.
- **New-namespace wiring is manual:** adding a namespace means adding its keys to
  `messages/en.json` AND making sure the provider passes the messages through (pick the
  namespaces the client tree needs). A namespace missing from the provider throws/returns
  empty in client components even though the JSON exists.

## Hard invariants

- Thin `app/**/page.tsx` mounts one page composition from `src/pages/<page>` — no logic,
  no fetching, no mock data in `app/`.
- FSD import direction is absolute: shared → entities → features → widgets → pages → app.
  A `ui` segment never imports an `api`/`model` segment of a **higher** layer; a UI-only run
  never imports RTK Query hooks at all.
- No shared chrome inside a page/feature. No sibling-slice imports on the same layer.
- Named function declarations, named exports (except platform-required page/layout defaults).
- Every component using hooks/state/interactive Mantine starts with `'use client'`.
- A UI-only task must not silently grow into data wiring.
- Names follow `GLOSSARY.md`; when a term conflicts, stop and ask — never rename silently.
