---
name: feature
description: >-
  End-to-end feature build: runs /ui-feature (layout from a design brief with mocks) and /feature-logic (real data/API/forms/mutations wired into that layout) back-to-back in one continuous run — a screen taken all the way from description to working feature. Use when the user wants the whole feature, not just layout or just logic. Triggers: '/feature', 'build the whole feature', 'implement this screen end-to-end', 'layout it and wire it up'.
---

# /feature

`/ui-feature` + `/feature-logic`, run back-to-back without a checkpoint in between. All
actual rules, gates and templates live in those two skills — this skill only **sequences**
them. `/ui-feature` stays UI-only with mocked data; `/feature-logic` then replaces those
mocks with real data (Neon treated as an external API). Nothing here duplicates their
content; when in doubt, the referenced skill's file is authoritative.

## When to use

- the user wants a screen built **and** wired to real data/forms/mutations in one go
- "implement this end-to-end", "build the feature including the API", "lay it out and wire it up"
- a `features.json` scenario whose `dependsOn` entries all pass is ready to implement

## When NOT to use

- pure layout, no logic → `/ui-feature`
- the component already exists, only logic missing → `/feature-logic`
- planning only → `/feature-plan`
- either half alone is cheaper — redirect to the single skill when that's all that's needed

## Preflight

Union of both skills' preflight, checked once, up front (see `../ui-feature/SKILL.md` and
`../feature-logic/SKILL.md`). In short:

- [ ] **Design brief** — a `/ui-feature-plan`/`/feature-plan` prompt, or a description clear
      enough to write the census from. No Figma exists; never ask for a frame link.
- [ ] **Contract source** — in-repo artifacts (schema/migrations, OpenAPI, `neon.ts`
      Function sources) or the live Neon branch via MCP/CLI. **Neither reachable → stop and
      ask:** mock this data for now, skip this piece of functionality, or something else.
      Silence is never mocks.
- [ ] **Placement** — route + `src/pages/<page>` and the slices involved; names per
      `GLOSSARY.md`. If missing — ask.
- [ ] **Scenario** — the `features.json` id this run serves (if any). Its `steps` are the
      acceptance criteria; do not invent extra scope. Work on one scenario at a time, and
      only one whose `dependsOn` entries all have `passes: true`.
- [ ] **Rendered check** — browser automation if the host has it, else curl smoke check +
      user visual review (`../ui-feature/references/browser-check.md`). Flag if missing.

## Workflow

1. **`/ui-feature`, full workflow, as written.** Follow `../ui-feature/SKILL.md`: census,
   structure manifest, gates G1–G7, static verification + rendered check. Data stays
   **mocked** — no API, no submit. Don't wire anything early.

2. **`/feature-logic`, full workflow, against the components `/ui-feature` just built.**
   Follow `../feature-logic/SKILL.md` (context → Step-0 → domain trace → contract → build
   §3–9 → `npm run check`), details in `../feature-logic/references/logic-context.md`. Its
   "component already exists" preflight is satisfied by step 1.
   - **Prompt carries a plan** (Step-0, domain map, trace) → trust it, don't re-derive.
   - **Free-form prompt, no plan** → assemble Step-0 and run the domain trace yourself.
     This overrides `/feature-logic`'s "propose a plan first" — stopping would break the
     no-checkpoint rule.
   - Wire the mocks `/ui-feature` left (mocked→real table), register in the store.

3. **Scenario walk + gate.** Run `npm run check` (the only gate). Then walk the scenario's
   `steps` end to end against the running app — direct requests beat code reading; collect
   evidence (response codes, rendered output, stored rows). Only after every step passes,
   set `passes: true` in `features.json` (in the same commit as the code). A failed step
   sets/keeps `passes: false` and is reported honestly. Steps needing an unavailable
   service/secret/inbox → say so; never imitate a successful run. Never rewrite `steps` or
   `description` to match the code — that is a requirements decision, proposed separately.

4. **One combined report — not two.** What was built (UI), what was wired (reads + writes),
   entities created/extended, the store diff, form + validation, slice if any, tokens/
   glyphs/primitives added, the rendered-check result, the scenario walk result per step,
   and anything skipped or left unverified.

## Hard "do nots"

- Do not skip either skill's gates because the other follows — each keeps its full set.
- Do not wire data during `/ui-feature`, or touch layout/styles during `/feature-logic`.
- Do not stop between the two skills to ask "continue?" — only stop for an actual preflight
  blocker (no brief, no contract and no agreed fallback, a genuinely ambiguous domain, a
  glossary conflict).
- Do not treat `/ui-feature`'s output as an external precondition to re-verify from scratch
  — it's the same run; read it once, wire it.
- Do not use this skill for a task only one half of — redirect.
- Do not silently fall back to mocked data when the contract is missing — ask.
- Do not run an oversized feature in one go: >5 sub-components → propose `/feature-plan`
  to split it into staged `/feature` prompts.
- Do not set `passes: true` on green checks alone — the scenario must be walked end to end.
- Do not invent scope beyond the scenario's steps.

## Cost

Sum of both skills' costs — the full-feature path, not the cheap one.
