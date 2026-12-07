---
name: ui-component
description: "Build a single reusable component from a variant-matrix spec (Button, IconButton, Tag, Badge, Input, Checkbox, small Slider, etc.) — no Figma in this project, the matrix is devised by /ui-component-plan or agreed in chat. Distills variant × size × color × state into ONE Mantine-style component with a typed props API and SCSS, mapping interaction states to CSS pseudo-classes. Triggers: '/ui-component', 'build this component', 'make this primitive'."
---

# /ui-component

Build a single reusable component from a **variant-matrix spec**: Button, IconButton, Tag,
Badge, Input, Checkbox, a small Slider, etc. The component sibling of `/ui-feature`.

The mental model is the opposite of `/ui-feature`:

- `/ui-feature` lays out a **screen** (region census of functional zones).
- `/ui-component` distills a **variant matrix** into ONE component with a typed
  **Mantine-style props API** (`variant` / `size` / `color` / …) and SCSS (theme Styles API
  and/or a component module). The matrix rows/columns are the **API axes** and the
  **interaction states**, not layout regions. State rows become CSS pseudo-classes
  (`:hover` / `:active` / `:disabled` / `:focus-visible`), never repeated elements.

There is no Figma: the spec comes from `/ui-component-plan` or chat, constrained by the
existing design system (`src/shared/ui/styles/_variables.scss` + `theme.tsx`).

## When to use

- the task is one reusable component with variant properties (`variant=…, state=…, size=…`)
- you arrived from a `/ui-component-plan` prompt, or `/ui-feature(-plan)` redirected here

## When NOT to use

- the task is a screen (zones, data, nav) → `/ui-feature`
- logic/data wiring → `/feature-logic`
- an existing component needs only a style fix → just do it

## Preflight (quick, mandatory)

- [ ] **Matrix spec.** Axes + value sets + per-cell token map (from the plan), or enough
      description to devise them. Missing → propose the axes and token map yourself from
      the design system and confirm in one question; never start blind.
- [ ] **Placement decided.** A component is NOT auto-shared/ui: a neutral primitive reused
      across domains → `src/shared/ui/<name>/`; a slice-only component → that slice's
      `ui/<name>/` (entities/widgets/features per FSD). If the plan states it, trust it;
      else ask once.
- [ ] **Stack ready.** Tokens + theme in `src/shared/ui`. If absent, bootstrap minimally
      per `references/mantine-tokens.md` §1 — not a blocker. `theme.module.scss` is
      optional prior art: create it when first styling via the Styles API.

## Workflow

1. **Context.** Read `references/mantine-tokens.md` — token discipline, theming layers,
   reuse ladder, component shapes, the `vars`/`styles` trap. Nothing else to pre-load.

2. **Recognition gate.** Confirm the task really is a component matrix. A screen
   (functional zones, real content, navigation) → stop and redirect to `/ui-feature`.
   Never run the matrix flow on a screen, never a region census on a matrix.

3. **Prior art (one file).** Prefer local: an existing shared/ui wrapper (e.g.
   `button/button.tsx`) + `theme.tsx` / `theme.module.scss`. Mirror that shape; do not
   reinvent it.

4. **Parse the API + build the full token map — enumerate ALL cells.**

   If the prompt carries the Props API + token map, trust it for decisions but verify
   completeness against the design system.

   a. **Axes.** Collect every distinct axis and its full value set; count cells and
      reconcile against `∏(value-set sizes)` — note intentionally absent cells.
   b. **Classify each axis:**
      - `state` (default/hover/pressed/disabled/focused) → **CSS pseudo-classes**, NOT a
        prop, NOT separate elements.
      - icon-only cells → boolean `iconOnly` — UNLESS they are a visually distinct square
        control at a different size: then a **separate Mantine component** (`ActionIcon`)
        with its own wrapper + theme entry, not a prop.
      - the rest → Mantine-aligned axes (`variant`, `color`, `size`).
      - defaults = the base cell's values.
   c. **Token map — every cell, base + per-state deltas** (§0c of the reference): fill /
      border / text / radius / padding / gap / height / icon size / focus ring, each
      resolved to `var(--token)`. Check every size and variant independently — never fill
      one cell and assume siblings match. Missing token → add it to `_variables.scss`
      (+ `colorsTuple` in `theme.tsx` when consumed as a `color` prop), then use it.
      No hex/rgb/px in component SCSS.
   d. **Sanity-check odd values against the design system.** A 16px radius on a 32px box
      would be a circle — if a spec value looks like an artifact, flag the discrepancy in
      the report instead of silently picking one reading.

5. **Implement — ONE component, Mantine + SCSS, states as pseudo-classes.**
   - File structure: `<placement>/<name>/<name>.tsx` (+ `<name>.module.scss` when needed),
     exported from the placement's barrel (`src/shared/ui/index.ts` for a kit primitive).
   - **Preferred patterns (shallowest that fits):** 1. `theme.extend` (`Button.extend({
     classNames, defaultProps })`) when it IS that Mantine primitive — `classNames`
     reference `theme.module.scss` (create it first if absent). 2. Thin `App*` wrapper +
     optional component module. 3. Custom presentational component only when Mantine has
     no equivalent — SCSS modules + tokens, typed `variant`/`size` props → SCSS modifiers.
   - **API:** typed props per axis + defaults; `children` = the label; `leftSection` /
     `rightSection` for icons (`iconOnly` hides children). Spread `...rest` to the
     underlying Mantine element. No routing, no mocks, no feature wrapper, no i18n inside
     the primitive — visible labels arrive as props (`children`, `label`), already
     translated by the calling slice via next-intl. A component receives props, it is not
     a feature.
   - **States:** in SCSS (`&:hover`, `&:active`, `&:disabled`, `&:focus-visible`) or the
     theme module — **never** a `state` prop, duplicated JSX, or a `vars`/`styles` function
     (inline style silently kills the pseudo-class — reference §4a).
   - **Colors:** new Mantine colors via `colorsTuple('var(--…)')` in `theme.tsx`.
   - **Icons:** shared `Icon`; reuse an existing `IconName` member (check the FULL union by
     meaning and appearance first); a genuinely missing glyph is generated into the sprite
     per `../ui-feature/references/icon-sprite.md` and reported.
   - **SCSS root class:** one top-level selector named for the component, parts nested
     `&_part` (theme.extend `classNames` keys are Mantine's contract — the one exception).

6. **Verify statically, then stop.** No browser, no dev server, no showcase page on your
   own initiative — the user reviews the rendered result themselves.

   a. Re-read the written component + SCSS against the Step-4 token map: every cell
      present, every state mapped to its pseudo-class, no hardcoded hex/px, every
      referenced token actually exists in `_variables.scss` (grep).
   b. **`npm run check`** — the project's only gate. Fix errors in the code, never by
      weakening lint.
   c. Report the axes, defaults, tokens/glyphs added, and anything you were unsure about.
      If the user asks to see the component, render the full matrix on a route they name
      and say it is there — they open the browser themselves.

## Output style

- One line: placement + prior art + axis list. No screen census, no route/mocks talk.
- Final: the component built, the API (axes + defaults), tokens added, judgement calls the
  user should eyeball.

## Hard "do nots"

- Do NOT treat the spec as a screen — no region census. Labels (Regular/Hover/Pressed) are
  API axes + states, not regions.
- Do NOT make `state` a prop or render one element per state.
- Do NOT compute per-state values in a `vars`/`styles` function (reference §4a).
- Do NOT fill one cell and assume the rest — enumerate every cell of the matrix.
- Do NOT guess tokens or hardcode hex/px; extend `_variables.scss` openly and report.
- Do NOT wrap the component in routing / mocks / a feature component — it takes props.
- Do NOT duplicate a sprite glyph; read the full `IconName` union first. Generate missing
  glyphs in the established style and report them.
- Do NOT write flat unrelated SCSS root classes — one root named for the component.
- Do NOT open a browser / start the dev server / create a showcase route unless asked.
- Do NOT place in shared/ui without deciding (kit vs slice).
- Do NOT use names that conflict with `GLOSSARY.md`.
