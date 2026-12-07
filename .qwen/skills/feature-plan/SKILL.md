---
name: feature-plan
description: >-
  Turn a free-form feature description (or a features.json scenario) into a ready-made prompt — or, for a large feature, a numbered SEQUENCE of prompts — for /feature: merges /ui-feature-plan's design/layout planning with /feature-logic-plan's domain tracing against the Neon contract. Writes no code. Use when the user wants a reviewable plan for a whole feature (screen + its logic) before the expensive /feature run. Triggers: '/feature-plan', 'plan the whole feature', 'plan the screen and its API together'.
---

# /feature-plan

Free-form description in → `/feature` prompt(s) out. Same relationship to `/feature` as
`/ui-feature-plan` has to `/ui-feature` and `/feature-logic-plan` has to `/feature-logic` —
the actual analysis steps and templates live in those two planners; this skill runs both
and merges their output. Small feature → one prompt; large (estimated ≥~1500 lines of
generated code, or LARGE by the layout planner's own criteria) → a numbered sequence of
`/feature` prompts, each a vertical slice run and reviewed in turn. Writes nothing to code.

## When to use

- the user describes a whole feature (screen + its data/forms/mutations) and wants a
  reviewable prompt before the expensive `/feature` run
- a `features.json` scenario is ready (its `dependsOn` entries pass) and needs a plan
- unsure about entity split, component breakdown, or resource shapes for the combined build

## When NOT to use

- pure layout plan, no logic → `/ui-feature-plan`
- the component exists, only logic to plan → `/feature-logic-plan`
- a filled-in template already supplied → straight to `/feature`

## Flow

1. **Layout side — run `/ui-feature-plan`'s Steps 0–4 in full**
   (`../ui-feature-plan/SKILL.md`): recognition gate, preflight, structural analysis
   (zones, census, manifest, components + FSD placement, variants, mocks, design-system
   extensions, i18n namespaces, fluid/responsive), cross-cutting widget classification.
   That planner is UI-only and mocks all data; the real data is planned in Step 2.

2. **Logic side — run `/feature-logic-plan`'s Steps 3–5 for the whole feature**
   (`../feature-logic-plan/SKILL.md`): domain/relation tracing (pass A schema owner + pass B
   contract route), resource classification, the Step-0 table (Q1 resources, Q2 endpoints
   reads **and** writes + public/private, Q3 global state, Q4 form, Q5 streaming,
   Q6 contract), Domain map, Form, Slice, Wire map, Store. The component doesn't exist yet,
   so "read the component, capture what's mocked" is replaced by what Step 1 planned: its
   **Mocks** are the mock data, its inert handlers are the placeholder actions, its state
   decisions feed Q3, a form on the screen means Q4 = YES.
   **Override:** if no contract source (in-repo artifacts or live Neon branch) is
   reachable, do not silently fall back to mocks — stop and ask: plan with mocks, skip the
   logic for that entity, or something else.

3. **Estimate generated-code size, decide SIMPLE vs LARGE.** Judge holistically from what
   Steps 1–2 found: sub-components and new primitives, entities NEW vs extended, forms/
   slices/streaming wire-ups. No fixed per-unit line counts.
   - **≲1500 lines → SIMPLE** (4a): one merged `/feature` prompt.
   - **≳1500 lines → LARGE** (4b): a sequence of `/feature` prompts.
   - **Also LARGE when the layout side alone is LARGE** (>5 sub-components or several
     independent sections) — slice until each block's layout half fits one `/ui-feature` run.

4a. **SIMPLE — merge into ONE prompt block, prefixed `/feature`**: everything the
   `/ui-feature-plan` template emits (screen/scenario/route/i18n, design brief, gates,
   census, manifest, components, variants, tokens, media, fluid/responsive, acceptance,
   mocks, prior art) **plus** the `/feature-logic-plan` sections (Contract, Step-0, Domain
   map, Relation→domain trace, Form, Slice, Wire map naming the planned mocks, Store). One
   shared domain map — the layout side supplies mocks and what the screen displays, the
   logic side traces them to entities and adds read/write endpoints. Merge Utils into one
   list; keep both prior-art lines (layout screen + entity of the same shape).

4b. **LARGE — a numbered sequence of `/feature` blocks**, each a self-contained vertical
   slice (its layout AND its logic together). Never split by layer.
   - **Slicing rule:** cut along user-visible capabilities ("shelf grid + its read
     endpoints", "add-review form + create mutation + TMDB search proxy"), regrouping
     regions so each slice owns the logic its components need. Decorative regions merge
     into the slice they visually belong to.
   - **Stage 0 — shell, only if needed:** route + page composition with empty slots + full
     census + design-system bootstrap. No logic ("no logic this stage"). Skip it when the
     first slice can create the shell itself.
   - **Stage 1..N — one block per slice**, in dependency order (reads before the writes
     that need them; scenario `dependsOn` respected). Each carries its layout (manifest,
     variants, mocks, slot filled), its logic (trace + endpoints + Form/Slice), and a
     one-line "done when" — ideally the scenario steps it makes pass.
   - **Entity ownership across stages:** an entity (and its Store line) belongs to the
     stage that FIRST needs it; later stages reference it as EXISTS, never re-declare.
   - A slice with no data/actions of its own is layout-only and belongs inside a
     neighboring slice; only as a last resort emit a one-sided block, and say why.

## Batch questions

Max **one** combined round — merge doubts from both halves into a single set of options.

## Output style

- 1–3 lines of reasoning at the top: what was seen, target page/slices, contract source,
  scenario id, size estimate + SIMPLE/LARGE call.
- Preflight problems first, then stop.
- **SIMPLE:** one code block — the merged `/feature` prompt.
- **LARGE:** numbered blocks (Stage 0 first only if a shell is needed), then a note: run
  them **one at a time**, in order, reviewing each result before the next.
- One batch question, if needed. A final parting note pointing at `/feature`.

## Hard "do nots"

- Do not emit `/ui-feature` + `/feature-logic` as two separate prompts for the same unit —
  every block is a `/feature` prompt (Stage 0's shell stays labeled `/feature`, logic half
  empty).
- Do not split by layer (all layout, then all logic) — vertical slices only.
- Do not skip the domain trace / write endpoints / Form / Slice sections because the
  layout side already planned mocks for the same data.
- Do not split when the estimate is under ~1500 lines and the layout side is SIMPLE.
- Do not skip the size estimate and default to SIMPLE — a logic-heavy feature can cross
  the threshold with a small screen.
- Do not wire the same entity into two stages — first need owns it.
- Do not silently plan with mocked fields when the contract is missing — ask.
- Do not drop the gates, Fluid layout, Responsive or Acceptance blocks when merging — they
  carry into every emitted block. Acceptance always includes `npm run check` + the scenario
  walk; `passes: true` only after a full end-to-end walk.
- Do not plan scope beyond the scenario's steps; do not rewrite `steps`/`description`.
- Do not launch agents. Do not write code. Do not ask more than one round of questions.
- Do not use names that conflict with `GLOSSARY.md`.

## Cost

Sum of both planners' costs (~10–20k tokens) — no agents, text-only. The LARGE branch
costs the same to produce; only the packaging changes.
