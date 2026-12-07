---
name: feature-logic
description: >-
  Logic wiring: replace mocks with RTK Query/API/forms/submit on an already-laid-out screen. Neon is treated as an external API (no backend repo). Use when the user runs /feature-logic or asks to connect data/logic to an existing UI feature.
disable-model-invocation: true
---

# /feature-logic

Standard logic-wiring task with low token usage. Wires real data / API / forms into a
screen whose visual surface already exists. Analog of `/ui-feature`, but for logic.

Stack: Redux Toolkit + RTK Query + a **local** entity-api factory (inspired by
`RonasIT/rtkq-entity-api`, not a dependency) + class-transformer models + RHF/Yup +
next-intl. **Neon is the external API** — Data API / Functions; there is no backend repo.
Public pages read server-side via `fetch` (optionally seeding RTK Query); private data is
RTK Query only; mutations are RTK Query with tag invalidation (+ `router.refresh()` when
public RSC data changed). Details: `references/logic-context.md`.

## When to use

- wire data into an existing screen (replace mocked list / single item)
- connect a feature to the API (queries + mutations)
- make an existing form actually submit
- add edit / delete / action handlers backed by mutations
- add a slice / listener for cross-screen state

## When NOT to use

- visual work (layout, styling) → `/ui-feature`
- the component doesn't exist yet → `/ui-feature` first
- >2 new domains + slice + realtime in one screen → not FAST; use the full
  `references/feature-logic-workflow.md`

## Preflight (fast, mandatory)

If an item fails — pause with one question.

- [ ] **The component already exists** at the given path. Read it — that is what you will
      wire (mocks → real data). If it doesn't exist — stop, there is nothing to wire yet.
- [ ] **Contract source.** In-repo artifacts (schema/migrations, OpenAPI, `neon.ts`
      Function sources, endpoint docs) **or** the live Neon branch via MCP/CLI — see
      `references/logic-context.md` "Contract source". If neither is reachable — warn once,
      check fields against the existing mocks, and don't guess missing routes (ask).
- [ ] **Prompt from `/feature-logic-plan`.** Ideally the user already sent the Step-0 +
      domain map + relation→domain trace. If they sent a free-form description without
      them — propose running `/feature-logic-plan` first, don't expand the full workflow
      reference inline.

## Workflow

1. **Context.** Open `references/logic-context.md` — the compressed source of truth. Don't
   open more rules until a trigger from its bottom table fires. Open
   `references/feature-logic-workflow.md` only on escalation.

2. **Restate Step-0.** Repeat the table from the prompt (or assemble it yourself for a
   free-form description). From this point on, "skipping" a step is legal only if its
   Step-0 answer was NO.

3. **Trust the plan.** If the prompt contains a domain map and a relation→domain trace —
   **do not re-derive** them. Check only what the prompt left empty, or what the contract
   directly refutes. No plan → run the domain trace per §1 (schema → contract → naming).

4. **Verify the contract.** For each endpoint confirm path, method and field names against
   the contract source. snake_case on the wire → `@Expose({ name: '…' })`. No matching
   route → stop, ask. Neither artifacts nor live branch → check against the mocks, note it
   in the final report. Decide public (server fetch) vs private (RTKQ) per read.

5. **Build, following the context steps (3 → 9):**
   - **Models** (§3) — `src/entities/<entity>/model/`; nested relations via
     `@Type(() => Other)` from the owner entity; shared models imported, not duplicated.
   - **Entity API** (§4) — 4A `createEntityApi` for a list-resource (`omitEndpoints` for
     missing verbs, custom via `.injectEndpoints`), 4B `createAppApi` for
     singleton/custom-only. Bootstrap `src/shared/api` on the first logic run.
   - **Slice + listener** (§5) — only if Q3 = YES. URL filters stay in searchParams.
   - **Form** (§6) — only if Q4 = YES. Schema class with static `validationSchema(t)`
     (next-intl `Shared` translator passed in); submit inline with `.unwrap()` in
     try/catch, API validation errors onto fields, `isLoading` on the button.
   - **Streaming** (§7) — only if Q5 = YES.
   - **Wire into component** (§8) — replace each mock/`console.log` per the mocked→real
     table. `app/` stays thin. No business logic in `useEffect`. Pure transforms >~10
     lines → the slice's `lib/`. New strings through next-intl.
   - **Register in store** (§9) — reducer + middleware (+ slice/listener), new tag types
     on the owning api.

6. **Verify.** Run **`npm run check`** — the only gate. Fix errors in the code, never by
   weakening lint. Walk the in-scope `features.json` scenario steps as far as the
   environment allows; report passed / failed / not-exercised honestly.

## Prior art

Read **one** existing domain of the same **resource shape** (list-resource, singleton,
custom-only), if the prompt named it or it's obvious. No more than one.

⚠️ Take prior art by **shape**, not by a shared entity class. A domain returning the same
class can have a different shape (`user` list vs `session` singleton). Copying the list
neighbor for a singleton produces `createEntityApi` with all `omitEndpoints` — the wrong
branch.

## Open additional rules only when triggered

See the trigger table at the bottom of `references/logic-context.md`.

## Output style

- Restate Step-0 (one block), then one result line per step. No verbose rule dumps.
- Final note: domains created/extended, the store diff, what was wired (mocked→real), what
  was deliberately skipped (no slice / no form / …), what is worth checking against the
  contract, scenario steps exercised vs pending.
- Max 2 blocking questions before start (besides preflight halts).

## Hard "do nots"

- Don't put api/slice/listener/model in `app/`; entity data lives in `src/entities`,
  cross-screen feature state in `src/features/<feature>/model`. Respect FSD import direction.
- Don't let raw JSON into the store/component — everything through `plainToInstance` /
  `instanceToPlain`.
- Don't duplicate a shared model per parent; don't inline a nested relation as a local
  class — it has its own entity.
- Don't force `createEntityApi` onto a singleton/custom-only resource — branch 4B.
  **Anti-pattern signature:** `omitEndpoints` with all verbs + a manual inject for every
  real route = the wrong branch.
- Don't wrap a hook call in `try/catch` (read `isError`/`error`); `.unwrap()` in try/catch
  only in an async submit/handler.
- Don't put business logic in `useEffect`; no `useEffect`-to-dispatch — that's a listener.
- Don't put URL filter state into Redux — searchParams is its home.
- Don't guess a route that isn't in the contract — ask.
- Don't call secret-bearing APIs (TMDB) from the client — proxy server-side.
- Don't touch JSX layout/styles — that's `/ui-feature`'s job. A field missing in the UI →
  report it, don't lay it out.
- Don't skip a step on the fly — the only legal skip is one whose Step-0 answer was NO.
- Don't expand `references/feature-logic-workflow.md` inline on a standard task.
- Don't add Ronas packages or axios without a concrete need — the factory is local, the
  transport is `fetchBaseQuery`.
- Don't set `passes: true` in `features.json` without a full end-to-end scenario walk.
