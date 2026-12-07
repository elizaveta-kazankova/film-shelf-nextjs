---
name: ui-feature-plan
description: 'Turn a free-form screen description into a ready-made prompt for /ui-feature: design brief, region census, structure manifest, component breakdown, variants, mocks, responsive decisions. No Figma in this project — the design is devised from the description and the existing design system. Writes no code, only the prompt.'
---

# /ui-feature-plan

Takes a free-form screen description and returns a filled-in prompt for `/ui-feature`.
Separates **fact gathering + design decisions** from the **layout work**, so the user can
review/adjust the prompt before the expensive run. There is no Figma: this planner also
**devises the design** (regions, structure, variants, typography roles, token extensions)
from the description, the domain (`GLOSSARY.md`, `features.json`) and the existing design
system — and writes it into the prompt as the design brief.

Auto-detects size: a simple screen yields **one** `/ui-feature` prompt; a large screen
(many sub-components or several regions) is split into a **sequence** — a shell stage plus
one stage per section — implemented and validated one at a time.

This command **writes nothing to code**. Only text in the chat.

## When to use

- the user gives a free-form description ("lay out the shelf page: poster grid, status
  filter, add button")
- the user is unsure about the component breakdown / placement
- the user wants to review the design decisions before the layout work starts

## When NOT to use

- a filled-in `/ui-feature` prompt already exists → go straight to `/ui-feature`
- logic / data / submit / API wiring → `/feature-logic-plan`
- one reusable component with variant axes → `/ui-component-plan`
- one small component / a style fix → just answer

## Flow

### 0. Recognition gate (before preflight)

This command plans **screens**. If the task is one reusable component described as a
variant matrix (variant × size × state — a button, badge, tag, input), it is NOT a screen:
flag it and redirect to `/ui-component-plan`. Stop until the user confirms.

### 1. Preflight (quick, mandatory)

If even one fails — pause with a single question, do not work around it.

- [ ] **Screen description.** What the screen is, who uses it, what it shows and does.
      A `features.json` scenario id counts as a description — read its `steps`.
- [ ] **Target page/route.** Where it lands: `app/<route>/page.tsx` + `src/pages/<page>`.
      Derive names from `GLOSSARY.md` (profile → `/users/[username]`, film → `/films/[tmdbId]`).
      If the user didn't say which screen — ask.
- [ ] **Design direction (first screen only).** If `src/shared/ui/styles/_variables.scss`
      doesn't exist yet, the prompt must carry a baseline design proposal (palette, type
      scale, spacing — per `../ui-feature/references/design-system.md`). Ask one batch
      question about brand preferences; otherwise propose and mark it as a judgement call.

### 2. Structural analysis (single pass, no agents)

Read the existing design system and one prior screen if any exist (`ls src/pages`,
`_variables.scss`, `theme.tsx`). Then derive, from the description + domain:

- **Functional zones** — what each horizontal band IS (header, shelf toolbar, poster grid,
  stats block, empty state, footer…), top→bottom. Name every zone the description implies.
- **Region census** — the complete region list, each with a disposition:
  `render-here` / `chrome` (→ `src/widgets/`) / `skip (reason)`. Reconcile against the
  description and the scenario steps: a region the scenario exercises but the description
  forgot is added; nothing is silently dropped.
- **Structure manifest** — per `render-here` region, the ordered content list: what each
  element is + sizing intent (hug/fill/fixed). Repeated regions: the slot list (card fields,
  table columns) — separate slots, none merged. Fit-content elements (badges, pills, icon
  buttons) marked so they render `width: fit-content`.
- **Component breakdown + FSD placement** — per region: entity representation →
  `entities/<entity>/ui`; user action → `features/<feature>/ui`; reused block →
  `widgets/<widget>/ui`; page glue → `pages/<page>/ui`. List a sub-component only when it
  earns its own file (own hook/state, `.map` item, 2+ uses) — prefer fewer, larger
  components; no pass-through wrappers. Flag prop-drilling risk and say where the state
  should live instead.
- **Interactive widgets** — slider/carousel/tabs/accordion/dropdown → a REAL working
  component (Mantine first), explicitly called out, never a static row.
- **Variant sets** — for every repeated element, the full enum of distinct variants + the
  token each maps to (status: watched → `--status-success`, … — values per `GLOSSARY.md`
  and the scenario). Derive from the domain, not one example.
- **Mock data shape** — 3–5 records with the design's fields, covering every variant.
- **Helpers / config** — non-trivial pure helpers → the slice's `lib/<name>.ts`; a value
  derived purely from one entity model's fields is a `get` on that model in
  `entities/<entity>/model/`, not a helper.
- **Media** — posters/content photos in a UI-only run → picsum/placehold at the right
  aspect via `next/image` (+ `remotePatterns`); real TMDB posters arrive at wiring time.
  UI glyphs → shared `Icon`; list needed glyph names, mark which are new (check the full
  `IconName` union first — a duplicate is a `/ui-feature` G6 FAIL).
- **Design-system extensions** — every token the screen needs that `_variables.scss`
  lacks: name → intent → proposed value, in the matching family. Typography roles → scale
  tokens. This is the devised design; the user reviews it here, before code.
- **i18n namespaces** — next-intl (single locale `en`): the slice's namespace in
  `messages/en.json`, a nested key per sub-component with strings, shared strings under
  `Shared`, prefixes `BUTTON_`/`LINK_`/`TEXT_` only. Write the namespace into the prompt so
  `/ui-feature` doesn't flatten sub-component keys or inline literals.
- **Fluid layout (ALWAYS)** — apply `../ui-feature/references/layout-and-responsive.md`
  (fluid + no-collision sections): reference width for `--max-content-width`, what breathes
  (fluid containers/fields/grids), what stays atomic px, trailing groups pinned with
  `margin-left:auto`, shrinkable middles `min-width:0` + truncate.
- **Responsive decisions** — no mobile frame exists; decide per region what stacks/hides/
  reflows at `$tablet`/`$mobile`, mid-band steps where a squeeze is possible, two-branch
  regions (table ↔ cards, sidebar ↔ drawer). State the convention (desktop-first default).

Anything genuinely ambiguous (a zone you can't classify, a brand decision) → the one batch
question in Step 5. Do not silently guess brand decisions; do not batch-question pixel
details — decide from the design system.

### 3. Classification of cross-cutting widgets

No speculative slices. Each cross-cutting widget (header, profile menu, notifications) →
one of three:

| Category | Condition | Action in the prompt |
| --- | --- | --- |
| `Reuse-existing` | The slice physically exists (`ls src/widgets/<name>` etc.) | Listed as imported, not created |
| `Local-component` | Doesn't exist, user wants it built now | Built in the slice that owns it (chrome → widgets; action → features) |
| `Placeholder` | Needed visually, inert here | Listed in the `Placeholder` section |

**Hard rule:** no `Reuse-existing` without an `ls` check. Ask only when it's unclear
whether the user wants it built now or left inert.

### 4. Prompt generation

**Branch on complexity — decide yourself, don't ask.** "Sub-components" = the count from
Step 2 (single-use hook-less markup does not count).

- **SIMPLE** — ≤5 sub-components and one cohesive screen → ONE code block.
- **LARGE** — >5 sub-components or several independent sections → a SEQUENCE:
  1. **Stage 0 — shell**: thin route + page composition with an empty slot per region, in
     order; full census listed; design-system bootstrap if needed. No region content.
  2. **Stage 1..N — one block per section**, in dependency order, each self-contained,
     saying which shell slot it fills.

Template for each block:

```
/ui-feature

Screen: <one line — what it is, who uses it>
Scenario: <features.json id, or "none">
Route: app/<route>/page.tsx → src/pages/<page>
i18n namespace: <SliceName> in messages/en.json (each sub-component with strings gets a
  nested <SliceName>.<SubName> key; shared strings → Shared; prefixes BUTTON_ / LINK_ / TEXT_ only)
Design brief: <2–4 lines — layout intent, mood, reference width; the devised design>

Hard gates G1–G7 (see ui-feature SKILL.md) — FAIL if open at handoff.
Design system: read _variables.scss + theme.tsx first; extend per the list below, never fork.

Region census (EVERY region dispositioned):
  - <Region 1> → render-here (src/pages/<page>/ui | entities/<e>/ui | features/<f>/ui | widgets/<w>/ui)
  - <header>   → chrome (src/widgets/header)
  - <…>        → skip (reason)

Structure manifest (per render-here region — ordered content, sizing intent):
  - <Region 1>: <e.g. toolbar: title + count-badge + filter-chip + add-button>
  - <Repeated region> slots: <card: poster (fixed ratio) | title+year (fill, truncate) | status-pill (hug) | rating (hug)>
  - Fit-content: <badges, pills, icon buttons>
  - Must-not (not in the brief — do not add): <e.g. no avatar on review rows>

Interactive (REAL working components):
  - <e.g. status filter = Mantine Tabs/SegmentedControl, actually switches>

Components (each earns its own file — hook/state, .map, or reuse):
  - <Root composition> — orchestration only
    - <Sub1> — placement + what is inside
    - <Sub2> — …

Utils (slice lib/): <name.ts — what it does>
Reuse (primitives): shared/ui: <AppButton, Badge, …> | mantine: <Table, Modal, …>
New primitive (build FIRST, if needed): src/shared/ui/<name>/ — short API
Reuse-existing (checked with ls): <slice — for what>
Placeholder (inert slots): <button/icon — what to render>

Variants (full set per repeated component → token):
  - <status: watched → --status-success, want_to_watch → --brand-primary, …>

Typography (roles → tokens): <title → --font-size-h1, body → --font-size-default, …>
Design-system extensions (new tokens): <name → value/intent, or "none">

Media: posters/content → picsum/placehold via next/image (+remotePatterns); glyphs → Icon
Icons needed: <search, plus, star — new: star (generate per icon-sprite.md)>

Fluid layout (ALWAYS):
  - Reference width: <N>px → --max-content-width
  - Breathe: <grid auto-fit minmax; toolbar search flex:1 min-width:0; …>
  - Atomic px only: <poster ratio box, icon buttons, avatar>
  - Trailing groups margin-left:auto; shrinkable text min-width:0 + ellipsis
  - Absolute chrome clearance (G7): <control → edge padding, or "none">

Responsive (decisions, desktop-first):
  - <Region 1> — <grid 4 → 2 @$tablet → 1 @$mobile>
  - <Region 2> — TWO-BRANCH: <desktop table + mobile cards>
  - Hidden/shown: <…>; mid-band steps: <where and why>

Acceptance:
  - npm run check green (the only gate; never weakened)
  - Rendered check per ui-feature references/browser-check.md: curl smoke check + visual
    sweep reference→~1024→~768→375 (browser tool if available, else user review, flagged pending)
  - Scenario steps walked as far as the UI-only surface allows; the rest listed as pending wiring
  - G1–G7 closed; every new token/glyph/primitive reported

Mocks: <3–5 records, ≥1 per variant>
Prior art: <closest existing screen, or "none — first screen">
```

### 5. Batch question (optional, max 1 round)

Merge all doubts into one question with options. Acceptable: brand direction on the first
screen; a widget built-now vs inert; an ambiguous zone. Not acceptable: pixel details,
missing photos (placeholder policy applies).

### 6. Final message

SIMPLE: "Copy the block above and send it to `/ui-feature`. Check first: the design brief,
the region census, the variant sets and the new tokens — that is the devised design."
LARGE: "Run the stages one at a time, in order; review each rendered result before the
next. Each later stage fills a shell slot." Optionally offer to launch right away.

## Hard "do nots"

- Do NOT write code — only the prompt. Do NOT launch agents.
- Do NOT skip the census or the manifest; every region dispositioned, every slot listed.
- Do NOT plan a variant set from one example — derive the full enum from the domain.
- Do NOT emit `Reuse-existing` without an `ls`; do NOT plan speculative slices.
- Do NOT over-decompose (no pass-through wrappers, no hook-less single-use splits).
- Do NOT plan hardcoded hex/px or a parallel palette — extensions go through the token list.
- Do NOT plan a duplicate sprite glyph — check the full `IconName` union first.
- Do NOT drop the Fluid layout / Responsive / Acceptance sections.
- Do NOT let a value pass silently through 2+ forwarding components — say where state lives.
- Do NOT use names that conflict with `GLOSSARY.md`.
- Do NOT flatten a sub-component's i18n keys into the slice root or plan inline string
  literals — every listed sub-component with strings gets its nested namespace.
- Do NOT ask more than one round of batch questions.

## Cost

~5–10k tokens: reads of the design system + glossary + scenario, a couple of ls/grep, no
agents, no code.
