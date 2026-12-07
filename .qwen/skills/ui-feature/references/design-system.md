# Design system — invented on the fly, kept consistent

There is **no Figma and no external design source**. The design is devised by the agent
from the user's description and evolves in the repo. The source of truth is what is
already written down:

1. `src/shared/ui/styles/_variables.scss` — the token set (colors, type scale, spacing,
   radii, shadows, breakpoints).
2. `src/shared/ui/theme.tsx` (+ `theme.module.scss`) — the Mantine theme bound to tokens.
3. The **design brief** in the prompt (from `/ui-feature-plan` or agreed in chat) —
   regions, structure, variants, typography roles, layout intent for this screen.

When the brief and the existing design system conflict, the design system wins for
anything it already defines (a screen must not invent a second green); extend it openly
when the screen genuinely needs something new, and say so in the final note.

## Bootstrap — the first screen establishes the baseline

If `_variables.scss` / `theme.tsx` do not exist yet, propose a minimal baseline **before**
laying out the screen (one short batch question if the user has brand preferences;
otherwise decide and report):

- **Palette:** one brand color (+ hover/pressed/disabled derivatives), neutral
  backgrounds (primary/secondary), text roles (primary/secondary/tertiary), status colors
  (success/warning/danger). Dark scheme is optional — if added, define both schemes in the
  same token names via Mantine's `cssVariablesResolver` / `[data-mantine-color-scheme]`.
- **Type scale:** `--font-size-h1 … --font-size-extra-small` + line-heights. One family
  via `next/font` (wired in `app/layout.tsx` as a CSS variable the tokens reference);
  a display family only when the brief asks for one.
- **Spacing/radii/shadows:** a small consistent set (`--spacing-xs…xl`, `--radius-sm…lg`,
  one or two shadows), not per-screen one-offs.
- **Layout constants:** `--max-content-width` (e.g. 1200px), `--screen-padding`,
  `--grid-gap`; SCSS breakpoints `$mobile: 767px`, `$tablet: 1023px`, `$small-desktop: 1199px`.

Register every color consumed as a Mantine `color` prop in `theme.tsx` via
`colorsTuple('var(--…)')`. Set Mantine `defaultRadius`, `fontFamily`, heading sizes from
the same tokens — never literals in the theme.

## Extending — every later screen

1. **Read the current tokens first** (`_variables.scss` + `theme.tsx`). Reuse by meaning,
   not by exact value: the brief's "muted label" is `--text-secondary`, not a new gray.
2. A value the system lacks → add a token in the matching family, name it by intent
   (`--brand-tertiary`, `--status-warning`), then use it. State pairs follow the existing
   convention (`*-hover`, `*-pressed`, `*-disabled`).
3. Never hardcode hex/rgb/px in slice SCSS or Mantine props; never fork a parallel palette
   in a feature. A new token is a design-system decision — list every added token in the
   final note so the user can veto it.
4. Typography roles map to tokens, not raw sizes: screen title → `--font-size-h1`,
   section title → `--font-size-h2`, body → `--font-size-default`, caption →
   `--font-size-small`. If the brief names a role the scale lacks, extend the scale.

## What replaces "read the frame"

The design brief must pin down, per region: purpose, ordered content (the structure
manifest), repeated-item variant set, typography roles, spacing intent, and interactive
behavior. Where the brief is silent, decide from the existing design system and the
project's domain (a film shelf: poster-forward cards, quiet metadata, one accent color),
and record the judgement call in the final note. **Never silently guess a brand decision**
(palette, logo, display font) — those are batch-question material.

Visual reference: there is none but the rendered result. The browser/user review pass
(`references/browser-check.md`) is where "looks right" is settled; keep the composition
deliberate and consistent with already-built screens (read one prior screen as prior art).
