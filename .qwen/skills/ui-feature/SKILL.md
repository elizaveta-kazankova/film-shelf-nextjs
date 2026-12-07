---
name: ui-feature
description: "Implement a screen's UI from a design brief (no Figma in this project): layout, modals, forms, tables/lists/cards, or a visual refactor without data wiring. Builds the visual surface with mocked data using the project's design system, Mantine + SCSS tokens and FSD placement, ending with a rendered check down to 375px. Triggers: 'build a screen', 'layout this page', 'create modal UI', '/ui-feature'."
---

# /ui-feature

UI-only task: lay out a screen from a **design brief** — the prompt produced by
`/ui-feature-plan`, or a description agreed in chat. There is no Figma; the design system
(`src/shared/ui/styles/_variables.scss` + `theme.tsx`) and the brief are the design source.
Visual surface only — mocked props, no data/API wiring. A component variant-matrix task is
`/ui-component`'s job (Recognition gate below); data/API wiring on an already-laid-out
screen is `/feature-logic`'s.

## Reference map (open the file for the part of the job you are on)

- **`references/architecture.md`** — FSD placement, primitive ladder, token pre-flight,
  shared/ui bootstrap, project rules (AGENTS.md / GLOSSARY.md / `npm run check`), invariants.
- **`references/design-system.md`** — how the design is invented and extended consistently;
  what replaces "read the frame".
- **`references/layout-and-responsive.md`** — region census, structure manifest, variant
  sets, fluid/rubber layout, no-collision flex recipes, responsive judgement, 3-width test.
- **`references/react-and-forms.md`** — React / state-effects / forms (RHF+Yup) cheat-sheets,
  Mantine wrapping shapes + SCSS conventions, decomposition thresholds.
- **`references/icon-sprite.md`** — reuse a glyph already in `IconName`; a missing glyph is
  generated into the sprite in the established style and reported.
- **`references/browser-check.md`** — the final rendered check: dev-server smoke check +
  visual/responsive sweep (browser automation if the host has it, else user review).

## When to use

- implement a screen's UI from a brief/description
- build modal or form visuals
- build table/list/card UI
- visual refactor without data wiring

## When NOT to use

- one reusable primitive with a variant API → `/ui-component`
- data/API wiring on an existing screen → `/feature-logic`
- planning only, no code → `/ui-feature-plan`

## Preflight (quick, mandatory)

If any one fails — pause with a single question, do not work around it.

- [ ] **Design brief.** A `/ui-feature-plan` prompt, or a description clear enough to write
      the region census from. Vague on purpose/regions → ask; vague on visual detail →
      decide from the design system and report (never block on pixel questions).
- [ ] **Placement.** Which page/route this is (`app/…` + `src/pages/<page>`), and which
      slices it touches. Derive from the brief; if the user didn't say which screen this
      is — ask. Check names against `GLOSSARY.md`.
- [ ] **Scenario (when applicable).** If this screen serves a `features.json` scenario,
      note its id — its `steps` are the acceptance script for the later `/feature` run.
- [ ] **Rendered check** — needed for the final step, not a start blocker. No browser tool
      is fine: the smoke check runs via curl and the visual sweep is handed to the user
      (`references/browser-check.md`). Never silently drop it.

## Recognition gate (run BEFORE the workflow)

`/ui-feature` lays out **screens**. If the task is actually "build one reusable component
with variant/size/state axes" (a button, badge, tag, input spec — a matrix, not a screen),
flag it in one line and redirect to `/ui-component` / `/ui-component-plan`. Do not run the
region census over a component spec.

## Workflow

1. **Context.** Read `references/architecture.md` and `references/layout-and-responsive.md`
   before writing code; open the others as the reference map directs. Read the current
   design system (`_variables.scss`, `theme.tsx`) — it outranks the brief on anything it
   already defines. If `src/shared/ui` doesn't exist yet, bootstrap it per
   `references/architecture.md` + `references/design-system.md` first.

2. **Trust the prompt for DECISIONS, verify COVERAGE yourself.** Placement, components,
   primitives, variants given by the plan are decisions — don't reopen them. But
   completeness is not a decision: reconcile the brief's region list against the user's
   original description/scenario; a region the description implies but the brief dropped
   is added (or asked about — max 2 blocking questions).

3. **Prior art (one file).** Read one local sample of the same screen type (list / detail /
   form / modal) if any exists. Do not open more than one.

4. **Design data — settle the design before JSX.**

   ### Hard gates (FAIL the task — do not declare done)

   | Gate | FAIL condition |
   | --- | --- |
   | **G1 Census-first** | JSX started before every region of the brief/description had a disposition (`render-here` / `chrome` / `skip`). |
   | **G2 Structure manifest** | A region built without its ordered content list; elements merged, invented by symmetry, or small ones (divider, caption, chevron) dropped. |
   | **G3 Mid-band intermediates** | A layout that crushes between the reference width and 375px with no intermediate `@media` step where the delta needs one. |
   | **G4 Absolute + aspect** | `position:absolute; inset:0` + flex/justify content overlay inside an `aspect-ratio`/fixed-height box. Image-as-background behind is OK; content pins to one edge. |
   | **G5 Assets default** | Blank box / invented brand SVG / blocking on "which photo?". Posters & content photos in a UI-only run → picsum/placehold at the right aspect in a real `next/image` slot (+ `remotePatterns`). |
   | **G6 Sprite discipline** | A glyph added that duplicates an existing `IconName` member (the full union was not read), an existing symbol edited, or a generated glyph not reported in the final note. |
   | **G7 No overlap (clearance)** | Absolute/fixed chrome whose sibling content doesn't reserve edge padding ≥ inset + size + gap at every width where the chrome is visible. Static grep check. |

   **4a. Census + disposition.** List every region top→bottom; disposition each
   (`references/layout-and-responsive.md`). Chrome → `src/widgets/`, flagged if not mounted.

   **4b. Structure manifest.** Per `render-here` region: ordered content, sizing intent
   (hug/fill/fixed), repeated-container slots. The JSX will map 1:1 onto it.

   **4c. Variant sets.** Every repeated component's full variant enum + token mapping
   (status pills, badges…). Mock data covers ≥1 record per variant.

   **4d. Tokens & typography.** Resolve every visual value to an existing token; missing
   ones are added per `references/design-system.md` (never hex/px in code). Map typography
   roles to the type scale. Verify custom fonts are actually loaded.

   **4e. Responsive decisions.** Per region: what stacks/hides/reflows when narrowed;
   two-branch regions flagged. Written as explicit `@media` rules, not hoped for.

5. **Implement.** Lay out all components in one pass; wire the thin `app/` route to the
   page composition. No parallel agents; >5 sub-components → too big for one run, propose
   splitting (the plan's stages).

   - **FSD placement per region** (`references/architecture.md`): entity representation →
     `entities/<entity>/ui`; user action → `features/<feature>/ui`; reused block →
     `widgets/<widget>/ui`; page glue → `pages/<page>/ui`. Same-layer slices never import
     each other. Everything the screen needs is created inside these slices or shared/ui —
     never a speculative extra slice.
   - **Decomposition thresholds** (`references/react-and-forms.md`): own folder only for
     own hook/state, `.map` item, or 2+ uses; no pass-through wrappers; helpers → `lib/`;
     single-use hook-less markup stays inline.
   - **Interactive widgets are real.** Tabs switch, accordion opens, carousel scrolls
     (Mantine's own components first; a light lib like `embla-carousel-react` only when
     Mantine has no equivalent — say so when adding it). A static row where the brief says
     carousel is a FAIL.
   - **Forms** per `references/react-and-forms.md`: schema class + `Form*` wrappers; submit
     stays `console.log(values)`.
   - **Strings** through next-intl (`references/architecture.md`): slice namespace +
     nested sub-component keys in `messages/en.json`, `BUTTON_`/`LINK_`/`TEXT_` prefixes,
     no inline literals in JSX.
   - **Icons** per `references/icon-sprite.md`: reuse first, generate missing glyphs in the
     established style, report additions.
   - **New shared/ui primitive** when the ladder says so — build it before the screen.
   - **Fluid + no-collision + responsive** rules from `references/layout-and-responsive.md`
     apply as you write every class: fluid wrappers, `margin-left:auto` trailing groups,
     `min-width:0` + ellipsis on shrinkable text, one-edge absolute anchors, mid-band steps.

6. **Static verification → rendered check (both mandatory).**

   a. **Census gate:** every `render-here` region is in the code; dispositions still sum to
      the full list.
   b. **Manifest gate:** per region, walk the 1:1 content list against the JSX — same count,
      order, nothing merged/invented/dropped; variant set captured per repeated item.
   c. **Token gate:** no inline hex/rgb/px; every `var(--token)` used actually exists in
      `_variables.scss` (grep — an invented name silently renders as nothing).
   d. **Icon gate (G6):** existing symbols unchanged; every new `IconName` has a symbol;
      no duplicates; additions listed for the final note.
   e. **SCSS root-class gate:** every touched module has exactly one top-level class named
      for its component, parts nested `&_child` (Mantine `classNames` keys are the exception).
   f. **Fluid/collision gates (G3/G4/G7):** grep touched SCSS/TSX for `justify-end`/`center`
      on shrinkable rows, bare fixed px on containers, missing `min-width:0`, absolute
      chrome without clearance — fix before handoff.
   g. **`npm run check`** — the project's only gate (typecheck + lint + build). Fix errors
      in the code, never by weakening lint.
   h. **Rendered check** per `references/browser-check.md`: dev-server smoke check via
      curl yourself; visual + 375px sweep via browser automation if available, else handed
      to the user and flagged **pending**. If a `features.json` scenario is in scope, walk
      its steps as far as the UI-only surface allows and report the rest as pending wiring.

7. **Report.** What was built (slices + files), tokens/glyphs/primitives added, judgement
   calls, what was intentionally skipped (mocks, no submit), the rendered-check result,
   and what remains for `/feature-logic`.

## Output style

- One line up front: placement + prior art + primitives. No rule dumps, no full self-check.
- Max 2 blocking questions before starting (besides preflight halts).
- Final note per Step 7 — brief, with anything ambiguous worth the user's eye.

## Hard "do nots"

- Do not start JSX before the census dispositions (G1) or build a region without its
  manifest (G2). Do not extract one repeated instance and assume the rest match.
- Do not hardcode hex/px or invent token names; the design system is read first, extended
  openly, never forked per screen.
- Do not blank-box images or invent brand SVG (G5); UI glyphs go through `Icon`, never
  `next/image`, never lucide/tabler.
- Do not duplicate a sprite glyph or edit existing symbols (G6); report every generated glyph.
- Do not write flat unrelated SCSS root classes; one root named for the component.
- Do not ship `justify-end` on shrinkable rows, fixed-px containers, `inset:0` flex overlays
  in aspect boxes, or chrome without clearance (G3/G4/G7).
- Do not thread a prop through 2+ components that only forward it — push state down, pass
  slots, or use a slice-local context; flag future slice state for `/feature-logic`.
- Do not wire data during this run — no RTK Query, no fetch, no real submit. A UI-only task
  must not silently grow into wiring.
- Do not create speculative slices, pass-through wrappers, or hook-less single-use splits.
- Do not import across the same FSD layer or upward; `app/` stays thin.
- Do not hand off without the rendered check or an explicit **pending user review** flag.
- Do not use names that conflict with `GLOSSARY.md` — stop and ask.
- Do not inline visible string literals or use i18n key prefixes outside
  `BUTTON_`/`LINK_`/`TEXT_`; do not flatten a sub-component's keys into the slice root.
- >5 sub-components → propose splitting into staged runs instead of one oversized run.
