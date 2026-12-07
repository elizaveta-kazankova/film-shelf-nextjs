# Layout & responsive — census, structure manifest, fluid/rubber, no-collision

The design source is the **design brief** (from `/ui-feature-plan` or agreed in chat) plus
the existing design system (`references/design-system.md`). There is no frame to read;
completeness is enforced against the brief's region list, and craft is enforced by the
rules below. These rules are stack-independent and apply to every screen.

## Region census first — the whole screen, not just the top

The brief's region list is the **complete** set of top-level regions. Give **every** one
an explicit disposition before writing JSX:

- `render-here` — part of this screen; lay it out.
- `chrome` — shared layout (site header / footer / nav shell) → `src/widgets/` (header etc.).
  Note it and (if not already mounted) flag it; do not silently drop it.
- `skip (reason)` — intentionally not built (UI-only scope); state the reason.

A region with **no** disposition is the silent-drop bug. Before "done": `render-here` +
`chrome` + `skip` must sum to the brief's full list. If the user described the screen in
free form (no plan), write the census yourself top→bottom from the description — every
band the description mentions, plus the chrome every screen implies — and reconcile it
against the description before building.

## Structure manifest — ordered content per region, 1:1

For each `render-here` region (table, form, toolbar, card, list, nav, modal, hero…), the
brief lists its content in order: what each element is and its sizing intent
(hug / fill / fixed). The JSX maps **1:1** onto that list — every element rendered, same
order & nesting, nothing merged, nothing invented, nothing dropped. Hard rules:

- **Do NOT merge sibling elements** — a label + value, name + sub-line, field + caption
  listed as siblings render as siblings, even if prior art stacked them.
- **Do NOT invent an element the brief does not list** — an avatar / icon / divider /
  badge / caption exists only if the brief names it. Never add one by symmetry with a
  neighbour ("this card has a poster, so that one must too" — check the brief).
- **Do NOT drop small elements** — a divider, trailing chevron, caption, spacer, status
  dot each get rendered. Silent omission is the difference between "looks close" and the
  agreed design.
- **Preserve order & nesting** — brief order = DOM order.
- **Repeated containers** (tables / lists / card grids): the brief's slot list sets count
  & order — table columns, card fields. Build that map first; never merge two fields into
  one slot to force a match.
- **Sizing intent drives width & alignment**: hug → `width: fit-content`; fill →
  `flex: 1` / `width: 100%`; fixed → a literal px width **only** for a genuinely atomic
  element (icon button, avatar, logo, badge, fixed-ratio media). A fixed width on a
  container / card / field / hero / form / table becomes fluid (`width: 100%; max-width: Npx`).
  A child's alignment comes from the parent's layout — do not add `align-self: center` /
  `margin-inline: auto` unless the brief centers it.

When the brief is silent on a detail, decide from the design system and prior art, and
record the judgement call in the final note. When the brief and prior art conflict, the
brief wins.

## Enumerate EVERY variant of repeated components

Do NOT design one instance and assume the rest match. For any element that repeats (rows,
cards, tags/badges, status pills), the brief must carry the **full variant set**: every
distinct value + the token it maps to (e.g. status: `watched` → `--status-success`,
`want_to_watch` → `--brand-primary`, `dropped` → `--status-danger` — names per
`GLOSSARY.md`). Mock data must include ≥1 record per variant. If the brief lists only one
example, derive the full set from the domain (the glossary's Status values, the scenario's
cases) and write it into the plan/report — a guessed binary is the failure this prevents.

## Fluid / rubber layout — ALWAYS ON

The design is described at one reference width; its widths are a snapshot, **not a pixel
law**. The layout stretches to fill its container and degrades gracefully at every width —
never a fixed-pixel block pinned left in dead space, never horizontal overflow.

- **Page / region wrapper:** full-bleed background; inner content
  `width: 100%; max-width: var(--max-content-width); margin-inline: auto;` +
  `padding-inline: var(--screen-padding)`. Content fills up to the max width, then centers
  with gutters.
- **Literal `width: Npx` ONLY for atomic elements** (icon button, avatar, logo, badge,
  fixed-ratio media). Containers / cards / search fields / heroes / forms / tables are
  fluid: `width: 100%; max-width: Npx;`, `flex: 1`, or a grid fraction.
- **Rows distribute space** with `display: flex` + `gap` + the grower on `flex: 1`.
- **Grids reflow:** responsive column count (`repeat(auto-fit, minmax(Npx, 1fr))` or
  `@media` steps), never one hardcoded count that overflows when narrowed.
- **Media:** `max-width: 100%; height: auto;`, aspect via `aspect-ratio: w / h`.
- **Fill the middle band** with intermediate `@media` steps wherever a side-by-side block
  would squeeze between the reference width and small screens.

## No-collision flex recipes — no overlap, no horizontal scrollbar, at ANY width

- **Bar / nav / header / toolbar:** row = `display: flex; align-items: center; gap: …`.
  Leading and trailing atoms → `flex-shrink: 0` (+ `white-space: nowrap` on their text).
  The ONE element allowed to absorb slack (search field, title) →
  `width: 100%; min-width: 0; max-width: Npx;`. Push the trailing group to the edge with
  **`margin-left: auto` on its first element, NOT `justify-content`**.
- **THE `justify-content: flex-end` / `center` TRAP — never on a row whose children can
  shrink.** When squeezed, they push overflow past the opposite (start) edge, on top of
  the previous sibling. Auto-margins collapse to 0 before overflow; `justify-content` does not.
- **Every shrinkable text cell needs `min-width: 0` + ellipsis**
  (`overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`). Flex/grid items
  default to `min-width: auto` and refuse to shrink → overflow/overlap. Must-stay-whole
  atoms → `flex-shrink: 0`.
- **Full-bleed chrome:** background on the full-width wrapper; content in the inner
  `max-width: var(--max-content-width); margin-inline: auto; padding-inline: var(--screen-padding)`
  column so header/footer line up with the body at every width.
- **Absolute chrome clearance:** any `absolute`/`fixed` chrome (carousel arrows, close
  buttons, FABs, corner badges) needs sibling content to reserve edge clearance — content
  padding on that edge ≥ chrome.inset + chrome.size + gap (≥8–16px) at every width where
  the chrome is visible; or hide the chrome at narrower widths. Verify statically: grep
  the positioned chrome + confirm the content's edge padding.

## Responsive — judgement, not a second frame

There is no mobile frame. Every screen is still expected to work from 375px up:

- Pick one convention per project and stay consistent: **desktop-first** with
  `@media (max-width: variables.$mobile)` / `$tablet` overrides (default here), or
  mobile-first `min-width`. Breakpoint vars live in `_variables.scss`
  (`$mobile: 767px`, `$tablet: 1023px`, `$small-desktop: 1199px`).
- Decide per region what happens when narrowed: columns stack, grids lose columns,
  sidebars become drawers or drop below, toolbars wrap or hide secondary actions. Write
  the decision into the plan's `Responsive` section; implement each as an explicit
  `@media` (or Mantine `hiddenFrom`/`visibleFrom`) rule — silence means "same at every
  width", which is rarely right.
- **Intermediate breakpoints always.** A jump straight from desktop to `$mobile` leaves a
  broken band. Any element whose sizing/spacing/typography/column count would squeeze
  between widths needs an extra `@media` step (~640/768/1024).
- A region structurally different between widths (desktop table ↔ mobile cards, sidebar ↔
  drawer) → **two branches** gated by `display: none` in the opposing `@media` (or Mantine
  visibility props), not one tree forced through overrides.
- **Absolute / fixed content inside an aspect-ratio / fixed-height container is the #1
  collision source.** Prefer image-as-background (absolute behind, content in normal flow
  with padding) or flex content inside the container. When absolute IS justified, anchor
  to ONE edge (`bottom: 0; left: 0; right: 0`), never `inset: 0` + flex/justify filling the
  box; add mid-band overrides so pinned content shrinks faster than its container.
- **Never assume a value carries across breakpoints** — fixed px written for the reference
  width apply everywhere unless overridden.

## 3-width sanity test (do it in your head before finishing)

At 375, the middle band (768–1024), and ultra-wide (≥1440): no element overlaps another, no
text is clipped, no horizontal scrollbar, absolute overlays fit their container, and every
element that should be hidden/shown at that breakpoint is. A layout that only looks right
at one width is a static screenshot, not a screen.

## Custom fonts must actually be loaded

If `_variables.scss` declares a non-system family, verify a `next/font` loader in
`app/layout.tsx` (`next/font/google` when available, else `next/font/local`) exposes it as
the CSS variable the token references, or an `@font-face` points at a real file. Without
it the family silently falls back — same token, two renders. Add the loader when you
introduce a token referencing a custom family, or flag it.
