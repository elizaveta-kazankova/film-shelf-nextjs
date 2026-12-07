---
name: ui-component-plan
description: 'Turn a component description into a ready-made prompt for /ui-component: devises the variant matrix (axes × states), the state→pseudo-class mapping and the per-cell token map from the description and the existing design system. No Figma in this project. Writes no code. Mantine + SCSS stack.'
---

# /ui-component-plan

Takes a **component description** ("a badge with success/warning/danger intents, two
sizes", "the primary button with loading state") and returns a filled-in prompt for
`/ui-component`.

The **component sibling** of `/ui-feature-plan`. The difference is fundamental:

- `/ui-feature-plan` reads a description as a **screen** — functional zones, region census.
- `/ui-component-plan` reads it as a **variant matrix** — one component in every
  `variant × size × intent × state` combination. The rows/columns are the **props API**
  and the **interaction states**, not layout regions.

There is no Figma `COMPONENT_SET` to read: this planner **devises the matrix** from the
description, Mantine's own conventions and the existing design system, and writes it into
the prompt as the spec. Running `/ui-feature` on a component spec is the failure this
command prevents.

This command **writes nothing to code**. Only text in the chat.

## When to use

- the user says "build the button / badge / tag / input / a small slider component",
  "make this primitive", with or without a variant list
- `/ui-feature(-plan)` detected a component-matrix task and redirected here

## When NOT to use

- the task is a **screen** (functional zones, real data, navigation) → `/ui-feature-plan`
- the component exists and only needs a style fix → just answer
- wiring data/logic → `/feature-logic-plan`

## Flow

### 1. Preflight (quick, mandatory)

- [ ] **Component description.** What it is, where it's used, which variants/states the
      user named. Enough to devise the axes; if even the purpose is vague — ask.
- [ ] **Placement target.** NOT auto-shared/ui: neutral primitive reused across domains →
      `src/shared/ui/<name>/`; slice-only → that slice's `ui/<name>/`. If unclear — ask once.
- [ ] **Component name.** kebab-case (`button`, `icon-button`, `status-pill`), checked
      against `GLOSSARY.md` when domain-flavored. Propose and confirm if vague.
- [ ] **Design system read.** `_variables.scss` + `theme.tsx` (`ls src/shared/ui`). Absent
      → note that `/ui-component` bootstraps minimally; not a blocker. Note whether
      `theme.module.scss` exists (create-before-wiring if not).

### 2. Recognition gate

Confirm the task really is one component with variants, not a screen. Zones/regions/real
content → stop and redirect to `/ui-feature-plan`. Do not force the matrix flow onto a screen.

### 3. Devise the variant axes (the API)

From the description + Mantine conventions + the design system:

1. **Collect every axis and its full value set** — enumerate the complete matrix, don't
   sample. Count cells vs `∏(value-set sizes)`; note intentionally absent cells.
2. **Classify each axis:**
   - **State axis** (`default | hover | pressed | disabled | focused`) → **NOT a React
     prop.** Maps to CSS pseudo-classes: default = base, hover = `:hover`, pressed =
     `:active`, disabled = `:disabled` (+ attr), focused = `:focus-visible`.
   - **Icon-only cells** → usually boolean `iconOnly`. **Exception:** when the icon-only
     cells are a visually distinct square control at a different size, they are a
     **separate Mantine component** (`ActionIcon`) with its own wrapper + theme entry —
     check existing shared/ui prior art for which shape the repo already chose.
   - **Everything else** → real props aligned with Mantine (`variant` / `size` / `color`).
     Prior art: an existing wrapper + `theme.tsx` Styles API.
3. **Defaults** = the base cell's values.
4. Keep the matrix minimal — only axes the description actually needs; don't invent a
   50-cell matrix for a badge with three intents.

### 4. Build the per-cell token map (complete, consistent)

For every `variant × size × color` base cell + hover/pressed/disabled/focused deltas,
capture fill / border / text / radius / padding / gap / height / icon size / focus ring —
each resolved to an existing token, or flagged as a token to add (name → intent → value,
in the matching family). Derive sibling values from the design system's conventions
(state pairs `*-hover`/`*-pressed`, the spacing scale) — **check every size independently**,
never assume one size's values carry to another. Never hardcode hex/px.

Sanity-check odd combinations against the design system (a radius that would turn a square
into a circle) and flag discrepancies in the prompt instead of silently picking a reading.

### 5. Prompt generation

Emit ONE code block:

```
/ui-component

Component: <name (kebab)>
Placement: <src/shared/ui/<name>/  OR  slice ui path>
Prior art: <existing wrapper + theme.tsx (+ theme.module.scss if present), or "none">
Implementation: Mantine wrapper and/or theme.extend + SCSS module
  - theme.module.scss present: <yes / NO — create before wiring classNames>
  - Own module: root selector = .<name_kebab>, parts nested &_part — never generic .root/.wrapper

Props API (axes):
  - variant: <filled | outline | subtle>
  - color:   <brandPrimary | statusSuccess | … (colorsTuple names)>
  - size:    <sm | md>
  - iconOnly: boolean (or: separate ActionIcon component — decided)
  - children: ReactNode ; leftSection/rightSection: ReactNode (shared Icon — reuse an
    existing IconName if one matches by meaning/appearance; a missing glyph is generated
    into the sprite per ui-feature references/icon-sprite.md and reported)
  defaults: <variant=…, color=…, size=…>

States → CSS pseudo-classes (NOT props, NOT separate elements):
  default → base ; hover → :hover ; pressed → :active ; disabled → :disabled (+attr) ; focused → :focus-visible

Token map (EVERY cell, base + state deltas — all resolved to tokens):
  - <variant=filled,color=brandPrimary>: bg var(--brand-primary) / hover var(--brand-primary-hover) / …
  - sizes: md = height/padding/radius/font tokens ; sm = …
  - <list EVERY combination; flag absent cells and judgement calls>

Missing tokens to add to src/shared/ui/styles/_variables.scss: <name → value/intent, else "none">
Theme colors to register in theme.tsx: <camelCase → var(--…), else "none">
Icons needed: <names — new: … (generate + report)>

Notes:
  - No routing, no mocks, no feature wrapper, no i18n inside the primitive. Label =
    children/props, translated by the calling slice (next-intl).
  - No showcase page and no browser check — the user reviews the result themselves.
  - npm run check is the gate.
  - <any intentional absent cell / discrepancy>
```

### 6. Final message

> Copy the block above and send it to `/ui-component`. Before launching, check: placement
> (shared vs slice), the axis names, and that the token map lists every cell — this is the
> devised spec.

## Hard "do nots"

- Do NOT run the screen flow on a component spec (and vice versa).
- Do NOT turn the state axis into a React prop / separate elements per state.
- Do NOT sample one cell — enumerate the full matrix; check every size independently.
- Do NOT auto-place in shared/ui without deciding.
- Do NOT plan hardcoded hex/px or a parallel palette — missing tokens go through the list.
- Do NOT plan a duplicate sprite glyph — check the full `IconName` union by meaning and
  appearance first.
- Do NOT plan a generic `.root`/`.wrapper` SCSS root for an own module (theme.extend
  classNames keys are Mantine's contract — the one exception).
- Do NOT invent axes the description doesn't need.
- Do NOT write code. Only the prompt in the chat.

## Cost

~3–6k tokens: reads of the design system + prior art, a couple of greps, no agents.
